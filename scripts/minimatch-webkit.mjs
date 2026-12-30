import { readFile } from "node:fs/promises";

const previousRange = String.raw`const rangeRe = /(?<![\\$])\{(-?\d+)\.\.(-?\d+)\}/g;`;
const portableRange = String.raw`const rangeRe = /\{(-?\d+)\.\.(-?\d+)\}/g;`;
const previousCallback = "const marked = pattern.replace(rangeRe, (m, lo, hi) => {";
const portableCallback = String.raw`const marked = pattern.replace(rangeRe, (m, lo, hi, offset) => {
            const preceding = pattern[offset - 1];
            if (preceding === '\\' || preceding === '$') return m;`;

/** @param {string} source */
export function replaceMinimatchRangeLookbehind(source) {
    if (source.split(previousRange).length !== 2 || source.split(previousCallback).length !== 2) {
        throw new Error("Review the minimatch WebKit compatibility transform after changing the dependency.");
    }
    return source.replace(previousRange, () => portableRange).replace(previousCallback, () => portableCallback);
}

/** @type {import("esbuild").Plugin} */
export const minimatchWebKit = {
    name: "minimatch-webkit",
    setup(build) {
        build.onLoad(
            { filter: /[/\\]minimatch[/\\]dist[/\\](?:esm|commonjs)[/\\]index(?:\.min)?\.js$/ },
            async ({ path }) => ({
                contents: replaceMinimatchRangeLookbehind(await readFile(path.replace(/\.min\.js$/u, ".js"), "utf8")),
                loader: "js",
            })
        );
    },
};
