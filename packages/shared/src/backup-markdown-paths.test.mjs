import { test } from "bun:test";
import assert from "node:assert/strict";
import { buildNotebookExportPaths, encodeRelativePath, replaceExportResourceUrl, sanitizeExportPathSegment } from "./backup-markdown";

test("rewrites an absolute resource URL as an archive-relative link", () => {
  const path = "/api/v1/resources/abc/blob";
  assert.equal(replaceExportResourceUrl("![a](https://notes.example" + path + ")", path, "assets/a.png", "https://notes.example"),
    "![a](assets/a.png)");
});

test("a cut through an emoji does not make URI encoding throw", () => {
  const stem = sanitizeExportPathSegment("a".repeat(99) + "🌿", "untitled");
  assert.doesNotThrow(() => encodeRelativePath(stem));
  assert.ok(!stem.endsWith("\uD83C"));
});

test("a long multibyte name leaves room for the memo asset directory suffix", () => {
  const name = sanitizeExportPathSegment("笔".repeat(100), "untitled");
  assert.ok(new TextEncoder().encode(name + ".assets").length <= 255);
});

test("truncation cannot leave a Windows-incompatible trailing period", () => {
  const name = sanitizeExportPathSegment("a".repeat(99) + ".more", "untitled");
  assert.ok(!name.endsWith("."));
});

test("an unmatched parenthesis in an attachment filename stays inside its Markdown destination", () => {
  assert.equal(encodeRelativePath("assets/a)b.png"), "assets/a%29b.png");
});

test("notebooks reparented to the export root share its collision namespace", () => {
  const paths = buildNotebookExportPaths([
    { id: "a", name: "Work", parentId: null },
    { id: "b", name: "Work", parentId: "deleted-parent" },
  ]);
  assert.equal(paths.get("a"), "Work");
  assert.equal(paths.get("b"), "Work (2)");
});
