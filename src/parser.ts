export function parseFilename(filename: string): { id?: string; name?: string } {
  // Match patterns like `pageTool页面工具栏.md` or `123-foo-bar.md` or `pageTool页面工具栏.en.md`
  // Try to split by first non-ascii sequence (Chinese chars) or by separator
  const base = filename.replace(/\.md$/i, "");

  // Attempt regex: id (ASCII letters/numbers/_-)+ then the rest as name
  const m = base.match(/^([A-Za-z0-9_-]+)(?:[._\- ]+(.+))?$/);
  if (m) {
    const id = m[1];
    const name = m[2] ?? undefined;
    if (name) return { id, name };
    return { id };
  }

  // fallback: if string contains CJK chars, split between ascii prefix and CJK
  const cjk = base.match(/^([A-Za-z0-9_-]*)([\u2E80-\u9FFF].+)$/);
  if (cjk) return { id: cjk[1] || undefined, name: cjk[2] };

  return { name: base };
}
