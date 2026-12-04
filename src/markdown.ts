import type { Change, TokenChange } from "./diff/types.js";
import { summarize } from "./diff/summary.js";
import { formatSummary, formatValue } from "./report.js";

const SEP = " › ";

/** Text from the file goes into adaptive code spans, so backticks and Markdown punctuation are never interpreted. */
export function code(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const longest = Math.max(0, ...(flat.match(/`+/g) ?? []).map((m) => m.length));
  const fence = "`".repeat(longest + 1);
  const content = flat === "" ? " " : flat;
  return `${fence}${content.startsWith("`") || content.endsWith("`") ? ` ${content} ` : content}${fence}`;
}

const prop = (p: { prop: string; from: unknown; to: unknown }) =>
  `${code(p.prop)}: ${code(formatValue(p.from))} → ${code(formatValue(p.to))}`;

function line(c: Change, label: string): string[] {
  const note = c.instances ? ` _(component used by ${c.instances} instance${c.instances === 1 ? "" : "s"})_` : "";
  return lineOnly(c, label).map((l) => l + note);
}

function lineOnly(c: Change, label: string): string[] {
  const name = code(label);
  switch (c.kind) {
    case "added":
      return [`- ➕ ${name} (${code(c.type)}) added`];
    case "removed":
      return [`- ➖ ${name} (${code(c.type)}) removed`];
    case "moved":
      return [`- ↪️ ${name} moved from ${code(c.fromTrail.join(SEP) || "(root)")}`];
    case "reordered":
      return [`- 🔀 ${name} layer order changed`];
    case "modified":
      return c.props.map((p) => `- ✏️ ${name} ${prop(p)}${p.derived ? " _(follows the text)_" : ""}`);
  }
}

function tokenLine(t: TokenChange): string[] {
  const name = code(`${t.entity} ${t.name}`);
  if (t.kind !== "modified") {
    const sign = t.kind === "added" ? "➕" : "➖";
    return [`- ${sign} ${name} ${t.kind}${t.detail ? ` (${code(t.detail)})` : ""}`];
  }
  return t.props.map((p) => `- ✏️ ${name} ${prop(p)}`);
}

/** The report as Markdown, grouped by page and top-level frame. Safe to paste into a pull request or a CI summary. */
export function formatMarkdown(changes: Change[], tokens: TokenChange[] = []): string {
  if (changes.length === 0 && tokens.length === 0) return "No changes.\n";

  const pages = new Map<string, Map<string, Change[]>>();
  for (const c of changes) {
    const page = c.trail[0] ?? "(document)";
    const frame = c.trail[1] ?? "";
    const frames = pages.get(page) ?? new Map<string, Change[]>();
    frames.set(frame, [...(frames.get(frame) ?? []), c]);
    pages.set(page, frames);
  }

  const out: string[] = [`**${formatSummary(summarize(changes, tokens))}**`, ""];
  for (const [page, frames] of pages) {
    out.push(`### Page ${code(page)}`, "");
    for (const [frame, group] of frames) {
      if (frame === "") {
        for (const c of group) out.push(...line(c, "(page)"));
        out.push("");
        continue;
      }
      out.push(`#### Frame ${code(frame)}`, "");
      for (const c of group) out.push(...line(c, c.trail.length > 2 ? c.trail.slice(2).join(SEP) : "(frame itself)"));
      out.push("");
    }
  }
  if (tokens.length > 0) {
    out.push("### Variables and styles", "");
    for (const t of tokens) out.push(...tokenLine(t));
    out.push("");
  }
  return out.join("\n").replace(/\n+$/, "\n");
}
