# 1.0

Well then, everyone: it has been roughly a year since I declared the 0.25 beta. During that time, we have concentrated mainly on fixing defects and completing the features that the project needed.

Version 1.0 has been in mind for some time. We have now brought together the work intended to make it possible: stronger CI, more detailed tests, an E2E runner suited to synchronisation, and testing tools for physical devices. These now form a coherent Kit rather than a collection of isolated pieces. With those foundations in place, it seems that the time has finally come to reshape the structure of this repository.

None of this would have been possible without your issue reports, pull requests, sponsorship, and the support provided through OpenAI's Codex for Open Source. I would like to express my gratitude once again. As with every pull request contributed to the project, code produced with Codex and similar tools is reviewed and audited by me, vrtmrz. Anyone interested in how I manage that process can refer to my dotfiles.

This will call for your help once again. I would be very grateful for your co-operation as we build a sounder foundation for the project and its future development.

Earlier releases remain available in the 1.0 release history, the 1.0 preview history, the 0.25 release history, and the legacy release history.

## Unreleased

### Synchronisation and storage

#### Fixed

- A received attachment of at least 50 MiB which the device already holds no longer stays pending. When the record of the file names the only current revision and the file system shows its size and modification time, the file is accepted without being read. It was tried again before every synchronisation without end, with its whole content gathered for each try, which kept a mobile device working for as long as the app was visible. The plug-in pins attested Commonlib `0.1.19-security.34`.
- The release audit is free of the advisories published for `minimatch`, `glob`, `terser`, `ws` and `cross-spawn`: the plug-in resolves `minimatch` 11.0.10, and the build and test toolchain resolves `terser` 5.51.4, `glob` 14.0.6, `ws` 8.23.1, `cross-spawn` 7.1.2 and WebdriverIO 9.33.1.
- On the mobile app, what was written leaves the device without waiting for a long receive. A save and a hidden app send the local changes beside a running synchronisation, and every Object Storage synchronisation sends the local changes before it receives the remote journals with documents. An edit made shortly after the app came back, and then left in a pocket, stayed on the phone until the app ran again and conflicted with edits made meanwhile. The plug-in pins attested Commonlib `0.1.19-security.33`.
- On the mobile app, a conflict check no longer opens the merge dialogue by itself. A dialogue which appeared while typing took the place of the on-screen keyboard, so a tap meant for a key chose a resolution. A notice with a link now opens the dialogue on request, and the in-editor status shows the conflict meanwhile. The desktop app is unchanged.
- A device's own consecutive saves of a note stay one revision chain. When a scan or a queued reflection reflected the device's own latest revision while a later save was not yet stored, the later text became a conflict on the parent of that revision, and resolving it could glue leftover text into the note. Every forced write beside the winner is now kept in a device-local record of the latest 50. The plug-in pins attested Commonlib `0.1.19-security.32`.
- On the mobile app, a release delivered through the vault to a bootstrap installation starts at the next start of the app. The running release keeps synchronising until then and a notice asks for a restart. Reloading the plug-in within the running app could leave Self-hosted LiveSync stopped, because the mobile app does not load a plug-in again in the same process.
- On the desktop app, an Object Storage request of a replication cycle which has waited more than three minutes without an answer is aborted, and the replication runs again. A stalled connection no longer holds the cycle, and every replication queued behind it, until Obsidian restarts.
- A saved revision records the size of the exact bytes it stores. A file rewritten between its stat and its read no longer produces a revision that receiving devices refuse to write. The plug-in pins attested Commonlib `0.1.19-security.31`.
- JSON conflicts in Object Storage vaults retain their original bytes for an explicit decision, even when automatic Markdown merging is enabled. Structural JSON merging no longer rewrites indentation, key order, or line endings. Byte-identical duplicate leaves can still collapse without synthesising content.
- Object Storage binary files compare decoded revision bytes during offline preparation, storage events, and explicit conflict selections. Unchanged content no longer creates a conflict beside an incoming change; real local edits remain preserved on their original branch. The plug-in pins attested Commonlib `0.1.19-security.30`.
- An empty file written from the database no longer becomes a fresh empty conflict when the storage event records the same revision and modification time again. An unchanged recorded empty revision can also be replaced by an incoming revision made on it when its reflection mark is missing; independently emptied files retain their conflict protection.
- A received deletion of a file which is already absent can complete during mobile start-up even when the path has no earlier local provenance. Existing files and paths with unresolved local publications retain their conflict protection.
- Object Storage start-up can prepare the local checkpoint alongside the remote listing. Replication reuses it only while the database, checkpoint writes, and validity interval still agree; stopping or changing the connection discards it and drains its pending read.
- Mobile devices using Object Storage can receive changes before the full local file/database scan finishes. Each incoming path protects offline edits and deletions before storage is changed, while the complete scan and persistent retries continue. The local chunk-safety check still performs a full initial inspection; a valid database-bound receipt lets subsequent starts inspect changes instead of repeating the complete history check.
- The one-time incomplete-document integrity check now waits for the initial remote synchronisation instead of delaying recently changed notes behind a full local content audit. The check still runs automatically after that synchronisation and remains available manually.
- Object Storage build reporting now accepts an R2 milestone read with a weak HTTP ETag while retaining the remote recovery lock. A changed object still refuses the conditional write and is read again before retrying.
- An accepted device on a recovery-locked Object Storage remote reports its running plug-in build in the milestone without unlocking the remote. The report uses a conditional write, so a concurrent lock or device-list change is retained.
- Files with a text suffix whose bytes are not valid UTF-8 are synchronised as binary content, preserving their original bytes. Valid UTF-8 continues to use text handling. Previously damaged revisions are not repaired automatically; restore the original bytes after every synchronising device has been updated.
- Object Storage connection settings are now encrypted before the host persistence boundary, scrubbed from the plaintext settings record, and restored after restarting the plug-in. Saving a pure S3-compatible profile no longer fails the plaintext-credential guard before the encrypted connection has been created.
- Finite Object Storage synchronisation now persists queued generations, resumes them after startup, serialises lease changes atomically across browser contexts, and advances remote journal cursors only after local application succeeds.
- Locked Object Storage remotes now reject unaccepted nodes before they can refresh milestone heartbeats, while accepted nodes retain read-only compatibility checks.
- A device restored by fetching an Object Storage remote no longer reads its whole local database again on every synchronisation cycle before receiving new changes. The first send after the restore still scans the received entries once.
- A file created, changed, deleted or renamed while the plug-in was starting, after the start-up scan had listed the vault but before the vault watcher began, no longer stays unsynchronised until the next start. A rename which only changes letter case, when file names are not case-sensitive, is still left to a later scan. These changes, and storage operations restored after a restart, now leave a file which still holds the revision this device last wrote or stored, so a newer edit received in the meantime is not replaced. A deletion received during start-up may still be undone to keep local work.
- Remediation mode reflects received documents again. The mode applies only the documents modified before the configured moment, and it prevents the start-up scan which readiness depends upon, so the plug-in stays unready for as long as the limit is configured. Holding received documents until readiness therefore left the mode unable to restore anything, which in practice means a fetch performed to recover an earlier state, since automatic replication does not start in this mode either. Received documents are applied again while the local database is usable, each one still within the configured limit, and storage events stay unqueued so local changes are not sent. A file whose local copy differs is preserved as a conflict; resolving conflicts automatically by the newest file can therefore take back part of what was restored.
- Received changes are no longer applied to the Vault before the plug-in is ready, such as during start-up or while fetching from the remote. Changes held back meanwhile, including those restored after a restart, are applied as soon as the plug-in becomes ready, without waiting for another change to arrive.
- A fetch performed in remediation mode can now complete. The mode reflects only the documents modified before the configured moment, and it prevents the reconciliation scan between storage and the local database; the fetch requested that prevented scan twice and treated each refusal as a failure, so it ended in an error after the local database had been reset. Both scans are now skipped in this mode, the files in the Vault are no longer stored in the database first, and the plug-in stays restricted afterwards instead of reporting readiness which the prevented scan cannot support. Rebuilding, which publishes the current Vault as the remote, is refused while the mode is active, before the local database is reset.
- A scheduled fetch now opens the detailed flow instead of Simple Fetch while remediation mode is active. After fetching, Simple Fetch reconciled the Vault with the local database directly, past the check which prevents that scan in this mode, so depending on the selected handling it stored the files in the Vault in the local database, wrote documents modified after the configured moment to the Vault, or deleted local files. Skipping only that scan would have restored nothing from most remotes: Simple Fetch suspends the reflection of received documents while fetching, so Object Storage and P2P remotes discard those documents, and a CouchDB Fast Fetch stores them in the local database without reflecting them. The detailed flow skips the scan in this mode too, and applies the documents it receives from a CouchDB or Object Storage remote within the limit, provided their reflection has not been left suspended. A P2P remote still restores nothing in this mode, because the detailed flow also suspends reflection while fetching from it and the received documents are discarded.
- Resetting the journal history of an Object Storage remote, or deleting the remote, is no longer undone by a synchronisation which is already running. Such a synchronisation now stops instead of recording what it did before the reset, so the next one sends everything again from the reset position. After another device has deleted the remote, this device also sends its own changes to the new remote again, and the ones the new remote already holds are skipped.
- Customisation Sync no longer handles a detected change to a configuration file before the plug-in is ready, such as a storage operation restored during start-up. The next scan of configuration files stores the change instead; during start-up, that is the scan performed while the local database is prepared.
- Customisation Sync no longer scans configuration files when settings are applied while all synchronisation is suspended, such as with the 'Toggle All Sync' command, and **Scan customisation periodically** no longer keeps scanning meanwhile. While synchronisation is active, applying settings still scans them once when **Scan customisation automatically** is enabled, as before.
- Received changes to files of at least 50 MiB are applied one at a time, and so are received changes which replace or delete a local file of at least 50 MiB; smaller files continue beside them. The start-up scan also processes files of at least 50 MiB one at a time, and so does the storing of changes in the Vault, for example when several large files are added at once. A received file of at least 50 MiB which can be written in parts is no longer loaded whole before it is written; only the availability of its chunks is checked first. A deletion or new version of a local file of at least 50 MiB no longer reads the whole file to look for unsynchronised changes when the file system still reports the modification time and size which this device recorded when it last applied that version from the database, and the change was made on that version. Otherwise the file is compared as before, and a local change is still preserved as a conflict. Deleting a binary file in the Vault no longer loads its content from the database either; only the availability of its chunks is checked. Several large files which arrive together are therefore no longer held in memory at the same time; how much memory a single large file needs still depends on the device.
- A file which the start-up scan could not process no longer stops start-up, provided the local database is ready and the scan itself completed. Start-up continues, synchronisation starts, and the log states how each such file is tried again. A file which could not be written from the database, typically because its chunks had not arrived when the app was closed while receiving it, is applied by the queue of received changes once the plug-in is ready. A change in the Vault which could not be stored into the database, or a deletion made while the app was closed, is queued again as a storage change. Anything else is tried again by the next full scan. A database which is not ready, a scan which could not run, or an error in the scan still stop start-up, as before.
- A received file whose chunks have not arrived is no longer dropped until the next start-up. It waits, also across a restart, and is tried again before every synchronisation until it is written or a newer version replaces it; only its first failure shows a notice. It also stops waiting when it is no longer synchronised, for example because of the size limit.
- A received file whose first storage write fails also waits across a restart and is tried again before the next synchronisation. A newer revision is checked before retrying, so an older queued copy cannot replace it. Repeated write errors for the same revision do not show repeated notices.
- With an Object Storage remote and **Sync on Startup** enabled, a synchronisation now starts as soon as the app starts or returns to the foreground, instead of one interval later. Applying saved settings does not start one.
- On the mobile app with an Object Storage remote, hiding the app now saves the open editors, stores those saved files directly under their file-event locks, and, when anything waits to be sent, starts a synchronisation before the app is frozen; the plug-in suspends only once it has finished. What cannot be sent then is sent at the next start or return to the app. Nothing is polled while the app is hidden.
- On the mobile app with an Object Storage remote, a replication lock left by a process which the system closed during a synchronisation is taken over at once, so the first synchronisation after the app is started again no longer waits up to 45 seconds for the lock to expire.
- With an Object Storage remote, a file whose content did not change is no longer stored as a new version when only its modification time differs, for example after the start-up scan, or after the plug-in wrote a received version under another time. Successive saves on one device form one chain of versions, also while the start-up scan or a synchronisation runs, instead of versions which conflict with each other. A version from another device which arrives while a file is being saved, or which has arrived but is not yet written to the file, is kept beside the local change as a conflict instead of being replaced by it.
- With an Object Storage remote, two different insertions at the same place, typically successive states of the same typing, are no longer merged automatically by keeping both as extra lines; such a conflict is left for you to resolve. An automatic merge is stored so that devices which merge the same versions create the same version, instead of two merges which conflict with each other.
- A synchronisation cycle with an Object Storage remote sends fewer requests: the synchronisation parameters are read once instead of twice, and the milestone is written only when this device's information in it changes, or every ten minutes, instead of in every cycle.
- The active remote configuration is recreated from the working connection settings when it cannot be decrypted because it was encrypted under an earlier passphrase of the device, so no decryption errors are shown for it at every start. The other configurations are left unchanged.
- With **Use Custom HTTP Handler** enabled (**Use internal API** in the Setup Wizard), setting up a new Object Storage remote, such as an empty Cloudflare R2 bucket, now completes. The handler turned every response with an error status into a failed request, so the synchronisation parameters and the milestone, which a new remote does not have yet, were treated as unreadable instead of absent, and the setup stopped. The handler now passes such responses to the storage client, as the default handler does: a missing object is recognised as absent, and any other error response is recognised as that error, so a transient server error is retried. A read which is refused or fails still stops synchronisation.
- With an Object Storage remote, a device which has several changes to receive now applies them in the order in which they were uploaded. They were applied in an order unrelated to that, so a note could arrive before its content and be reported as unreadable until the rest had arrived, and an old version of a frequently edited note could stay as a conflict although a newer version already contained it. A note with such a conflict was not written to the Vault, so the file stayed missing or out of date on that device until the conflict was resolved. Changes uploaded at the same moment are applied together, and an upload which is tried again no longer replaces what is already stored.
- An instance of the plug-in which has been unloaded, for example when the plug-in is disabled or reloaded, no longer does anything on behalf of the vault afterwards. From the moment its unload begins it starts no synchronisation, stores no change from the vault, and writes no received change to the vault, whatever timer or listener of it still fires. It could previously start a synchronisation when a deferred task ran, when the window was hidden or shown, or when a synchronisation which was still unwinding ended, and could keep storing and applying changes until its database had closed. Changes which arrive meanwhile are found by the scan of the next start.

#### Improved

- With an Object Storage remote, notes no longer wait for large files. A device sends the content of large files separately from everything else. A device which has much to receive first applies the notes and other changes in the order in which they were uploaded, then sends its own changes, and only then fetches the content of large files, smallest first, for about fifteen seconds at a time. It then synchronises again at once, so what you write meanwhile is sent between those rounds, and it goes on until everything has arrived. A large file is written once its content has arrived; until then it waits without a notice. A notice still appears when content is missing and nothing more is on its way, also after the app was restarted. A hidden mobile app fetches no content of large files, also when it synchronises to send what you wrote, and goes on at the next synchronisation after it is shown again. Content of large files which cannot be fetched does not hold the rest back, and is reported once it has failed twice in a row. What devices with an earlier version uploaded is received in upload order as before, and they receive what this version uploads in the same way. Behaviour with CouchDB is unchanged.
- With an Object Storage remote, the content of deleted files can now be removed from the remote. The new setting **Remove the content of deleted files from the remote**, in the synchronisation settings, is off by default and belongs to the device: enable it on each device, and only once all your devices run a version which has it. A device with the setting on removes, while it synchronises, the large content which no file uses any more, whichever device deleted the file, and also when it never fetched that content itself. Nothing is removed which a file still uses, also not when the file is only one side of an unresolved conflict, and content must have been found unused twice, at least ten minutes apart, before it goes. Notes and other small changes stay in the remote as before, and so does what the devices keep locally. A device which synchronises afterwards does not fetch the removed content and does not report it as missing, also when it receives the file and its deletion one after the other, and a file which uses the same content again is sent with it. A Setup URI does not carry the setting to another device. Content which earlier versions uploaded is removed by desktop devices only, a limited amount at a time, and on a mobile device with a very large vault the removal is left to desktop devices. The content of a deleted file can then no longer be restored from the remote; it remains in the trash and local history of the devices which had the file.
- The plug-in can install a newer release of itself from a signed package file which arrives in the vault. It is off until a file of trusted public keys, `trusted-release-keys.json`, is placed in the plug-in's own folder; without that file no package is even read, and there is no setting for it. A package, any file with the extension `.livesync-release`, is installed only if it carries a valid signature from a trusted key, is meant for this plug-in, holds exactly the three plug-in files with matching SHA-256 hashes, and holds a build with a higher release number than the one which is running. The plug-in then stages the files, backs the current ones up, waits until nothing is being synchronised, replaces its files, reloads itself and checks that the new build is running. If the new build does not load, the previous files are put back, the previous build is started again, and that package is not tried again. Every outcome is shown as a notice, and nothing has to be done on the device. The plug-in never fetches code from the network, never writes anything but its own three files, and never writes, replaces or removes the file of trusted keys; Hidden File Sync and Customisation Sync leave that file alone in both directions. The install waits until the plug-in has finished starting before it reloads, so a package already in the vault at start-up does not cut start-up short. The package format, the rules and their order, and what the feature does not protect against are described in [Installing signed releases through the vault](docs/release_install.md).
- Nothing synchronised can reach the plug-in's own folder under a name the file system resolves but no folder lists, such as a short name (`OBSIDI~1`), a trailing dot, or an ignorable code point. The plug-in's storage layer refuses every create, write, append, removal, directory creation, and the create or rename-target of the vault API, when a path reaches an existing folder or file by a name that folder does not list. Before this, a document whose path named a hidden location in a spelling the vault did not hold could be written straight to disk; the folder's files were kept out only because they do not normally appear in the vault, which was not enforced.
- Every build now carries a release number, which is declared in `security-release.json`. A production build fails unless the built `main.js` carries it exactly once, and a release tag must name it.
- Each device reports the build it runs in its entry of the remote milestone: the SHA-256 of the `main.js` it loaded, as `plugin_main_js_sha256`, and its release number, as `plugin_release_number`. A change is written with the next synchronisation, so an installation can be confirmed from another device by comparing the hash with the checksums of the release.

## 1.0.21

26th August, 2026

It is becoming more 'ordinary' with each release, but please let me know if anything has become less convenient.

### Interface and translation

#### Fixed

- Remote Configuration section headings no longer overlap their contents when scrolling on mobile. Action buttons in Remote Configuration, Maintenance, and Patches now remain inside the settings pane on narrow screens.

## 1.0.20

~~1.0.19~~ was cancelled because prerelease validation exposed an incorrect warning at start-up.

25th August, 2026

I know this is the second time I have said it, but I had grown quite fond of the settings screen. It seems, however, that a simpler, healthier life is called for.

### Interface and translation

#### Fixed

- Compatibility pause warnings now direct you to the dedicated compatibility review instead of the Change Log.
- The Obsidian 1.13 settings page now waits for saved settings before choosing its initial layout. This prevents a spurious missing-replicator warning at start-up, keeps configured devices on the Synchronisation-first layout even when automatic synchronisation triggers are disabled, and keeps Quick Setup first on unconfigured devices.

#### Improved

- Settings page names, controls in General Settings, Quick Setup actions, and Advanced controls now use Obsidian 1.13's native settings interface and global search, while retaining their familiar icons. The landing page keeps Remote Configuration and Sync Settings together, places Appearance, Logging, and Extra menus under General Settings, and groups maintenance, optional features, advanced settings, and help by purpose. Earlier supported Obsidian versions continue to use the pane-based interface.
- Settings changes which require database initialisation now use a focused Setup Manager dialogue to choose between existing synchronisation data and the files in the current Vault. The selected reset or rebuild is reserved before the settings are saved, while cancelling offers a separate, explicit settings-only fallback.

## 1.0.18

24th August, 2026

### Synchronisation and storage

#### Fixed

- Reset and rebuild workflows now use the local database selected by their updated settings, preventing stale data from reopening after a **Database Suffix** change. If database initialisation does not complete, the workflow remains paused instead of continuing with incomplete state.

#### Improved

- Rebuilds now recheck restored file events against the current Vault, use current file contents, and finish processing them before the plug-in reports readiness.

## 1.0.17

23rd August, 2026

### Interface and translation

#### Fixed

- Settings generated from the settings manifest, Setup Wizard configuration summaries, and warnings about externally changed settings now honour **Display language** when a translation is available, instead of remaining in English (PR #1123). Thank you to @nimula for the contribution!

### Peer-to-peer synchronisation

#### Improved

- P2P connection profiles now provide four **P2P message size** presets and a **Connection path** choice between **Automatic** and **TURN relay only**. Smaller messages can improve compatibility on paths which fragment or drop larger WebRTC messages, while relay-only routing requires a configured TURN server. P2P connection strings and encrypted Setup URIs preserve both choices.
    - Thank you to @andrewschreiber for the detailed fragmentation diagnosis and working 800-byte threshold in vrtmrz/livesync-commonlib#97, which informed this compatibility design.
- An optional self-hosted Coturn Compose starter is now available for P2P deployments that need a TURN relay. It uses a pinned upstream image and documents its network, credential, security, and verification boundaries.

## 1.0.16

19th August, 2026

### Conflict handling and recovery

#### Fixed

- **Back to this revision** in Document History now restores the selected content as a new non-deleted successor revision before reflecting it to the Vault. A readable revision restored after a logical deletion therefore remains restored through later synchronisation instead of being overwritten by the deletion.
    - If the file changes while restoration is in progress, the operation stops instead of extending a stale revision. Existing conflicts remain available through **Inspect conflicts and file/database differences**.

### Synchronisation and storage

#### Improved

- One-shot CouchDB synchronisation now releases stalled web-compatible connection checks before replication starts, so a later synchronisation can make a fresh attempt (Commonlib 0.1.16).
    - The 60-second safeguard applies only to pre-replication checks. It does not limit ordinary synchronisation, and the **Use Internal API** path is unchanged.
