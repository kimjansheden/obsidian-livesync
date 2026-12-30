import { fireAndForget } from "octagonal-wheels/promises";
import { REMOTE_MINIO, type RemoteDBSettings } from "@vrtmrz/livesync-commonlib/compat/common/types";
import { LiveSyncJournalReplicator } from "@vrtmrz/livesync-commonlib/compat/replication/journal/LiveSyncJournalReplicator";
import type { LiveSyncAbstractReplicator } from "@vrtmrz/livesync-commonlib/compat/replication/LiveSyncAbstractReplicator";
import type { LiveSyncCore } from "@/main";
import { compatGlobal, type CompatTimeoutHandle } from "@vrtmrz/livesync-commonlib/compat/common/coreEnvFunctions";
import { AbstractModule } from "@/modules/AbstractModule";

export class ModuleReplicatorMinIO extends AbstractModule {
    /** Whether the application has resumed since it was loaded, which the start-up does first. */
    private resumedOnce = false;
    private startupListingTimer?: CompatTimeoutHandle;
    private prepared?: {
        replicator: LiveSyncJournalReplicator;
        settings: string;
        done: Promise<void>;
        taken: boolean;
    };

    private prepareStartupListing(): Promise<boolean> {
        if (
            !this.services.API.isMobile() ||
            isApplicationHidden() ||
            this.resumedOnce ||
            this.prepared ||
            !this.settings.isConfigured ||
            !this.settings.syncOnStart ||
            this.settings.remoteType !== REMOTE_MINIO ||
            !this.settings.endpoint ||
            !this.settings.bucket ||
            this.services.appLifecycle.hasUnloaded()
        )
            return Promise.resolve(true);
        const replicator = new LiveSyncJournalReplicator(this.core);
        replicator.retainStartupPreparationOnClose = () =>
            !this.resumedOnce &&
            !isApplicationHidden() &&
            !this.services.appLifecycle.hasUnloaded() &&
            !this.settings.suspendFileWatching &&
            !this.settings.suspendParseReplicationResult;
        this.prepared = {
            replicator,
            settings: JSON.stringify(this.settings),
            done: replicator.client.prepareRemoteListing().catch(() => {}),
            taken: false,
        };
        return Promise.resolve(true);
    }

    private async stopPreparedListing(): Promise<boolean> {
        compatGlobal.clearTimeout(this.startupListingTimer);
        this.startupListingTimer = undefined;
        const prepared = this.prepared;
        if (prepared) {
            prepared.replicator.retainStartupPreparationOnClose = undefined;
            prepared.replicator.closeReplication();
            await prepared.done;
            this.prepared = undefined;
        }
        return true;
    }

    _anyNewReplicator(settingOverride: Partial<RemoteDBSettings> = {}): Promise<LiveSyncAbstractReplicator | false> {
        const settings = { ...this.settings, ...settingOverride };
        if (settings.remoteType == REMOTE_MINIO) {
            const prepared = this.prepared;
            const canReuse = prepared && !this.resumedOnce && prepared.settings === JSON.stringify(settings);
            const replicator = canReuse ? prepared.replicator : new LiveSyncJournalReplicator(this.core);
            if (canReuse) prepared.taken = true;
            // Every synchronisation asks, also the one which sends what was written when the application is hidden.
            replicator.mayReceiveDeferredContent = () => this.mayReceiveDeferredContent();
            return Promise.resolve(replicator);
        }
        return Promise.resolve(false);
    }

    /**
     * Whether large content which the replicator puts off may be fetched now.
     *
     * Not while a mobile application is hidden: the system may stop it at any time, and what it was started for
     * then, sending what was written, must not wait for large content.
     */
    private mayReceiveDeferredContent(): boolean {
        return !(this.services.API.isMobile() && isApplicationHidden());
    }

    /**
     * Synchronise at once when the application starts or returns to the foreground, instead of an interval later.
     *
     * Applying saved settings suspends and resumes the application as well; that does not synchronise, apart from the
     * first resume, which is the one of the start-up. A synchronisation which fails leaves its work pending, and the
     * periodic replication tries again.
     */
    _everyAfterResumeProcess(): Promise<boolean> {
        if (!this.services.appLifecycle.isReady()) return Promise.resolve(true);
        const atStartUp = !this.resumedOnce;
        this.resumedOnce = true;
        if (!atStartUp && this.services.control.isApplyingSettings()) return Promise.resolve(true);
        if (this.services.appLifecycle.isSuspended()) return Promise.resolve(true);
        if (this.settings.remoteType != REMOTE_MINIO || !this.settings.syncOnStart) return Promise.resolve(true);
        fireAndForget(() => this.services.replication.replicate());
        return Promise.resolve(true);
    }

    /**
     * Synchronise again at once after a synchronisation which received content the replicator had put off.
     *
     * Large chunks are fetched last and only for a while in each synchronisation. Documents which waited for them
     * are tried again before the next one, and more chunks may remain, so that one starts now instead of an interval
     * later. A hidden mobile application starts none: it may be stopped at any time, and synchronises when it
     * returns.
     */
    _continueAfterDeferredReceive(): void {
        if (this.services.replicator.finiteReplicationActivityCount.value !== 0) return;
        if (this.settings.remoteType != REMOTE_MINIO) return;
        if (!this.services.appLifecycle.isReady() || this.services.appLifecycle.isSuspended()) return;
        if (!this.mayReceiveDeferredContent()) return;
        // An answer which is left untaken here is cleared by the next synchronisation, so it cannot start one late.
        // The replicator is looked for without reporting that none is active, as nothing is replicated yet.
        if (!this.services.replicator.peekActiveReplicator()?.takeDeferredReceiveContinuation()) return;
        fireAndForget(() => this.services.replication.replicate());
    }

    override onBindFunction(core: LiveSyncCore, services: typeof core.services): void {
        services.appLifecycle.onSettingLoaded.addHandler(() => {
            if (this.services.API.isMobile() && this.startupListingTimer === undefined) {
                // Prewarm the connection without putting SDK setup on the settings lifecycle's critical path.
                this.startupListingTimer = compatGlobal.setTimeout(() => {
                    this.startupListingTimer = undefined;
                    void this.prepareStartupListing();
                }, 0);
            }
            return Promise.resolve(true);
        }, 50);
        services.appLifecycle.onSuspending.addHandler(() =>
            this.prepared?.taken ? Promise.resolve(true) : this.stopPreparedListing()
        );
        services.appLifecycle.onUnload.addHandler(() => this.stopPreparedListing());
        services.replicator.getNewReplicator.addHandler(this._anyNewReplicator.bind(this));
        services.appLifecycle.onResumed.addHandler(this._everyAfterResumeProcess.bind(this));
        services.replicator.finiteReplicationActivityCount.onChanged(() => this._continueAfterDeferredReceive());
    }
}

/** Whether the window of the application is hidden. A host without such a window is never hidden. */
function isApplicationHidden(): boolean {
    return typeof activeWindow !== "undefined" && activeWindow.document.hidden;
}
