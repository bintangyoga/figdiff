type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Remove values FigCraft only adds when it saves a file again, so that an old file and the same
 * file saved by a newer FigCraft compare as equal. Found by running `figcraft-cli convert` on
 * FigCraft's own examples (see `scripts/compat-check.mjs`):
 *
 * - `guides: []` on the page is written as nothing at all,
 * - `layout.content_align: "auto"` is added to every auto layout.
 *
 * Only values equal to the default are dropped; real settings are kept.
 */
export function dropDefaults(props: Raw): Raw {
  const out: Raw = { ...props };
  if (Array.isArray(out.guides) && out.guides.length === 0) delete out.guides;
  if (isObject(out.layout) && out.layout.content_align === "auto") {
    const { content_align: _ignored, ...rest } = out.layout;
    out.layout = rest;
  }
  return out;
}

/** The mark FigCraft 0.21.0 leaves in a layer's `plugin_data` when it is renamed by hand. */
const NAMED_BY_HAND = "figcraft.named";

/**
 * Remove what FigCraft 0.21.0 and later note on a layer for themselves, which says nothing about the design:
 * `guid` (a random token, new for every copy) and the "renamed by hand" mark. The new name is still reported.
 */
export function dropBookkeeping(props: Raw): Raw {
  const { guid: _guid, ...out } = props;
  if (isObject(out.plugin_data) && NAMED_BY_HAND in out.plugin_data) {
    const { [NAMED_BY_HAND]: _named, ...rest } = out.plugin_data;
    if (Object.keys(rest).length > 0) out.plugin_data = rest;
    else delete out.plugin_data;
  }
  return out;
}
