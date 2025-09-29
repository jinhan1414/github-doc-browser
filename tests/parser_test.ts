import { assertEquals } from "https://deno.land/std@0.204.0/testing/asserts.ts";
import { parseFilename } from "../src/parser.ts";

Deno.test("parseFilename simple id-name", () => {
  const r = parseFilename("pageTool-页面工具栏.md");
  assertEquals(r.id, "pageTool");
  assertEquals(r.name, "页面工具栏");
});

Deno.test("parseFilename cjk name", () => {
  const r = parseFilename("pageTool页面工具栏.md");
  assertEquals(r.id, "pageTool");
  assertEquals(r.name, "页面工具栏");
});
