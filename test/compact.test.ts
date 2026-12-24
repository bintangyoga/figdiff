import { describe, expect, it } from "vitest";
import { expandCompactDocument, isCompactDocument } from "../src/parser/compact.js";
import { documentToTree } from "../src/parser/document.js";

const network = {
  vertices: [
    { x: 0, y: 0, radius: 0 },
    { x: 4, y: 4, radius: 0 },
  ],
  segments: [],
};

/** A component with an icon and a label, an instance of it, and a loose vector, as FigCraft 0.19.0 saves it. */
const full = {
  format: "figcraft",
  version: 1,
  name: "Cards",
  pages: [1],
  next_id: 9,
  nodes: {
    "1": { id: 1, name: "Page", type: "page", children: [2, 5, 8] },
    "2": { id: 2, name: "Card", type: "component", parent: 1, children: [3, 4], width: 100, height: 40, fills: [{ type: "solid" }] },
    "3": { id: 3, name: "Icon", type: "vector", network, parent: 2, width: 4, height: 4, visible: false },
    "4": { id: 4, name: "Label", type: "text", characters: "Hi", style: { size: 12 }, parent: 2, width: 20, height: 14 },
    "5": { id: 5, name: "Card", type: "instance", component: 2, parent: 1, children: [6, 7], width: 100, height: 40, source: 2 },
    "6": { id: 6, name: "Icon", type: "vector", network, parent: 5, width: 4, height: 4, source: 3 },
    "7": { id: 7, name: "Label", type: "text", characters: "Bye", style: { size: 12 }, parent: 5, width: 20, height: 14, source: 4 },
    "8": { id: 8, name: "Arrow", type: "vector", network, parent: 1, width: 4, height: 4 },
  },
};

/** The same document as FigCraft 0.20.0 saves it: a shared vector table and mirror layers. */
const compact = {
  ...full,
  vectors: [network],
  nodes: {
    ...full.nodes,
    "3": { id: 3, name: "Icon", type: "vector", vectorRef: 0, parent: 2, width: 4, height: 4, visible: false },
    // Shown in the instance though hidden in the component: `visible: true` is the default, so the full form leaves it out.
    "6": { mirror: true, id: 6, source: 3, parent: 5, visible: true },
    // Its text differs, so the whole kind is written.
    "7": { mirror: true, id: 7, source: 4, parent: 5, kind: { type: "text", characters: "Bye", style: { size: 12 } } },
    "8": { id: 8, name: "Arrow", type: "vector", vectorRef: 0, parent: 1, width: 4, height: 4 },
  },
};

describe("compact documents (FigCraft 0.20.0)", () => {
  it("recognizes the compact form", () => {
    expect(isCompactDocument(compact)).toBe(true);
    expect(isCompactDocument(full)).toBe(false);
  });

  it("leaves a full document as it is", () => {
    expect(expandCompactDocument(full)).toBe(full);
  });

  it("expands mirrors and shared vectors into the full form", () => {
    const expanded = expandCompactDocument(compact);
    expect(expanded.vectors).toBeUndefined();
    expect(expanded.nodes).toEqual(full.nodes);
  });

  it("gives the same tree as the full form", () => {
    expect(documentToTree(compact)).toEqual(documentToTree(full));
  });

  it("resolves a mirror of a mirror", () => {
    const nodes = {
      ...compact.nodes,
      "1": { ...full.nodes["1"], children: [2, 5, 8, 9] },
      "9": { mirror: true, id: 9, source: 6, parent: 1, name: "Icon copy" },
    };
    const expanded = expandCompactDocument({ ...compact, nodes }).nodes as Record<string, unknown>;
    expect(expanded["9"]).toEqual({ ...full.nodes["6"], id: 9, source: 6, parent: 1, name: "Icon copy" });
  });

  it("uses a mirror's own vectorRef in place of its source's network", () => {
    const other = { vertices: [{ x: 1, y: 2, radius: 0 }], segments: [] };
    const nodes = { ...compact.nodes, "6": { mirror: true, id: 6, source: 3, parent: 5, vectorRef: 1, visible: true } };
    const expanded = expandCompactDocument({ ...compact, vectors: [network, other], nodes }).nodes as Record<string, unknown>;
    expect(expanded["6"]).toEqual({ ...full.nodes["6"], network: other });
  });

  it("reads the layer fields FigCraft 0.21.0 added", () => {
    const withNodes = (nodes: Record<string, unknown>) => expandCompactDocument({ ...compact, nodes }).nodes as Record<string, unknown>;
    const repeat = { kind: "circle", count: 6 };
    const component = { ...full.nodes["2"], guid: "a".repeat(32), docs_url: "https://example.com", markdown: "# Card", repeat };

    // The mirror's own values win over the ones it takes from its source.
    const mirror = { mirror: true, id: 5, source: 2, parent: 1, guid: "b".repeat(32), docs_url: null, markdown: "# Mine", repeat: null };
    const instance = withNodes({ ...compact.nodes, "2": component, "5": mirror })["5"] as Record<string, unknown>;
    expect(instance).toMatchObject({ guid: "b".repeat(32), markdown: "# Mine" });
    expect(instance).not.toHaveProperty("docs_url");
    expect(instance).not.toHaveProperty("repeat");

    // They belong to the layer, not to its kind, so a mirror of another kind keeps its source's.
    const other = { mirror: true, id: 5, source: 2, parent: 1, kind: { type: "instance", component: 2 } };
    expect(withNodes({ ...compact.nodes, "2": component, "5": other })["5"]).toMatchObject({
      type: "instance",
      markdown: "# Card",
      repeat,
    });
  });

  it("reports broken references", () => {
    const withNodes = (nodes: Record<string, unknown>) => () => expandCompactDocument({ ...compact, nodes });
    expect(withNodes({ "2": { mirror: true, id: 2, source: 3 }, "3": { mirror: true, id: 3, source: 2 } })).toThrow(/cycle/);
    expect(withNodes({ "2": { mirror: true, id: 2, source: 2 } })).toThrow(/references itself/);
    expect(withNodes({ "2": { mirror: true, id: 2, source: 99 } })).toThrow(/missing source node 99/);
    expect(withNodes({ "2": { id: 2, name: "V", type: "vector", vectorRef: 5 } })).toThrow(/invalid vectorRef 5/);
  });
});
