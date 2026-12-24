type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Keys that belong to the layer itself rather than to its kind. Every other key of a layer (`type`,
 * `network`, `characters`, `component`, ...) comes from its kind, which a mirror can replace as a whole.
 */
const LAYER_KEYS = new Set([
  "id",
  "guid",
  "name",
  "parent",
  "children",
  "source",
  "guides",
  "visible",
  "locked",
  "opacity",
  "blend",
  "transform",
  "width",
  "height",
  "fills",
  "strokes",
  "stroke",
  "effects",
  "corners",
  "constraints",
  "layout",
  "child_layout",
  "clip",
  "is_mask",
  "mask_type",
  "show_mask",
  "repeat",
  "grids",
  "exports",
  "interactions",
  "motion",
  "overflow",
  "scroll_position",
  "styles",
  "bound",
  "var_modes",
  "scale_factor",
  "bool_op",
  "constrain_proportions",
  "exposed",
  "dev_status",
  "dev_changed",
  "dev_note",
  "overrides",
  "prop_refs",
  "plugin_data",
  "annotations",
  "code_links",
  "docs_url",
  "dev_resources",
  "measurements",
  "board",
  "markdown",
]);

/**
 * The value a layer field has when FigCraft leaves it out of `document.json`. A mirror writes a field
 * whenever it differs from its source, even when the value is this default, while a full layer leaves
 * it out. Dropping these keeps both forms the same for the diff.
 */
const LAYER_DEFAULTS: Raw = {
  guid: "0".repeat(32),
  guides: [],
  visible: true,
  locked: false,
  opacity: 1,
  blend: "passThrough",
  transform: [1, 0, 0, 1, 0, 0],
  fills: [],
  strokes: [],
  stroke: { weight: 1, align: "inside", sides: null, cap_start: "none", cap_end: "none", join: "miter", miter_limit: 4, dashes: [] },
  effects: [],
  corners: { radii: [0, 0, 0, 0], smoothing: 0 },
  constraints: { horizontal: "left", vertical: "top" },
  layout: null,
  child_layout: {
    sizing_h: "fixed",
    sizing_v: "fixed",
    absolute: false,
    min_w: null,
    max_w: null,
    min_h: null,
    max_h: null,
    grid_column: null,
    grid_row: null,
    grid_column_span: 0,
    grid_row_span: 0,
  },
  clip: false,
  is_mask: false,
  mask_type: "alpha",
  show_mask: false,
  repeat: null,
  grids: [],
  exports: [],
  interactions: [],
  motion: {},
  overflow: "none",
  scroll_position: "scrolls",
  styles: { fill: null, stroke: null, effect: null, grid: null, text: null },
  bound: {},
  var_modes: {},
  scale_factor: 1,
  bool_op: null,
  constrain_proportions: false,
  exposed: false,
  dev_status: "none",
  dev_changed: false,
  dev_note: "",
  overrides: [],
  prop_refs: {},
  plugin_data: {},
  annotations: [],
  code_links: [],
  docs_url: null,
  dev_resources: [],
  measurements: [],
  board: null,
  markdown: null,
};

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => sameValue(v, b[i]));
  if (isObject(a) && isObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => k in b && sameValue(a[k], b[k]));
  }
  return false;
}

/** True when `doc` uses the compact layout FigCraft 0.20.0 introduced: mirror layers or a shared vector table. */
export function isCompactDocument(doc: Raw): boolean {
  const nodes = doc.nodes;
  if (!isObject(nodes)) return false;
  return Object.values(nodes).some((n) => isObject(n) && (n.mirror === true || (n.vectorRef !== undefined && n.vectorRef !== null)));
}

/**
 * Turn a compact `document.json` (FigCraft 0.20.0 and later) back into the full form older FigCraft
 * releases write, so a file compares the same whichever release saved it.
 *
 * The compact form changes two things, and keeps everything else:
 * - a vector network used more than once is stored once in a top-level `vectors` list, and each layer
 *   that uses it has `vectorRef` (its index) in place of `network`;
 * - a layer that mirrors another (an instance's layers mirror the component's) is written as
 *   `"mirror": true`, `source`, `id`, `parent`, `children`, plus only the fields that differ from the
 *   source layer, and `kind` (or `vectorRef`) when its kind differs.
 *
 * Documents without these return unchanged. Errors name the layer, as FigCraft does.
 */
export function expandCompactDocument(doc: Raw): Raw {
  if (!isCompactDocument(doc)) return doc;
  const nodes = doc.nodes as Record<string, unknown>;
  const vectors = Array.isArray(doc.vectors) ? doc.vectors : [];

  const vector = (ref: unknown, id: string): unknown => {
    const net = typeof ref === "number" && Number.isInteger(ref) ? vectors[ref] : undefined;
    if (net === undefined) throw new Error(`Node ${id} has an invalid vectorRef ${JSON.stringify(ref)}`);
    return net;
  };

  const resolved = new Map<string, Raw>();
  const resolving = new Set<string>();

  const resolve = (id: string): Raw => {
    const done = resolved.get(id);
    if (done) return done;
    const raw = nodes[id];
    if (!isObject(raw)) throw new Error(`Mirror references missing source node ${id}`);
    if (resolving.has(id)) throw new Error(`Mirror cycle involving node ${id}`);
    resolving.add(id);

    let out: Raw;
    if (raw.mirror === true) {
      const sourceId = String(raw.source);
      if (raw.source === undefined || raw.source === null) throw new Error(`Mirror node ${id} has no source`);
      if (sourceId === id) throw new Error(`Mirror node ${id} references itself`);
      out = { ...resolve(sourceId) };
      out.id = raw.id;
      out.source = raw.source;
      if (raw.parent === undefined || raw.parent === null) delete out.parent;
      else out.parent = raw.parent;
      if (Array.isArray(raw.children) && raw.children.length > 0) out.children = raw.children;
      else delete out.children;

      const hasRef = raw.vectorRef !== undefined && raw.vectorRef !== null;
      if (isObject(raw.kind) || hasRef) {
        for (const key of Object.keys(out)) if (!LAYER_KEYS.has(key)) delete out[key];
        if (hasRef) Object.assign(out, { type: "vector", network: vector(raw.vectorRef, id) });
        else Object.assign(out, raw.kind);
      }
      for (const [key, value] of Object.entries(raw)) {
        if (!LAYER_KEYS.has(key) || key === "id" || key === "source" || key === "parent" || key === "children") continue;
        if (key in LAYER_DEFAULTS && sameValue(value, LAYER_DEFAULTS[key])) delete out[key];
        else out[key] = value;
      }
    } else {
      out = raw;
      if (raw.vectorRef !== undefined && raw.vectorRef !== null) {
        const { vectorRef, ...rest } = raw;
        out = { ...rest, network: vector(vectorRef, id) };
      }
    }

    resolving.delete(id);
    resolved.set(id, out);
    return out;
  };

  const expanded: Record<string, Raw> = {};
  for (const id of Object.keys(nodes)) expanded[id] = resolve(id);
  const { vectors: _vectors, ...rest } = doc;
  return { ...rest, nodes: expanded };
}
