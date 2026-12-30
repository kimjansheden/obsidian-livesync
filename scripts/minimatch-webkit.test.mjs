import assert from "node:assert/strict";
import { test } from "node:test";
import esbuild from "esbuild";
import { minimatch } from "minimatch";
import { minimatchWebKit, replaceMinimatchRangeLookbehind } from "./minimatch-webkit.mjs";

test("the compatibility transform refuses an unrecognised input", () => {
    assert.throws(() => replaceMinimatchRangeLookbehind("export {};"), /Review the minimatch/);
});

test("the compatible bundle preserves numeric ranges and escaped literals", async () => {
    const { outputFiles } = await esbuild.build({
        stdin: { contents: "export { minimatch } from 'minimatch';", resolveDir: process.cwd() },
        bundle: true,
        write: false,
        format: "esm",
        platform: "browser",
        plugins: [minimatchWebKit],
    });
    const source = outputFiles[0].text;
    assert.equal(/\(\?<!/u.test(source), false, "The browser bundle must omit lookbehind syntax");
    const { minimatch: compatible } = await import(
        `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
    );
    const patterns = ["{1..200}", "chapter-{1..200}{-150..-1}.md", "\\{1..200}", "${1..200}", "@({1..200}|sample)"];
    const paths = ["1", "200", "201", "chapter-10-30.md", "{1..200}", "${1..200}", "sample"];
    for (const pattern of patterns) {
        assert.deepEqual(
            paths.map((path) => compatible(path, pattern)),
            paths.map((path) => minimatch(path, pattern))
        );
    }
});
