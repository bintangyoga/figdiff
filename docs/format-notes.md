# .figcraft format notes

> Status: **in progress (Phase 0).** Findings below come from reading FigCraft's own example files (`examples/*.figcraft`, document `version: 1`). They are observations, not an official specification, and may change as FigCraft evolves.

## Archive

A `.figcraft` file is a zip archive containing:

| Entry | Notes |
| --- | --- |
| `document.json` | The whole design. Everything figdiff needs for a semantic diff. |
| `thumbnail.png` | Present in the examples. |
| `images/`, `versions/`, `branches/`, `library/` | Optional, according to FigCraft's documentation. Not present in the examples checked. |

## `document.json`: top level

| Key | Type | Meaning |
| --- | --- | --- |
| `format` | string | Always `"figcraft"`. figdiff rejects anything else. |
| `version` | number | Document format version. `1` in all examples. |
| `name` | string | Document name. |
| `pages` | number[] | Ids of the page nodes, in order. |
| `nodes` | object | **Flat** map from id (as a string key) to node. |
| `next_id` | number | Counter for the next new node id. |
| `current_page` | number | Page that was open when saved. |
| `variables` | object | `{collections, variables}`: collections with modes (for example "Theme": Light/Dark), and variables with a value per mode. Compared (as tokens). |
| `styles` | array | Compared (as tokens). |
| `document_colors`, `comments`, `imageIndex` | arrays | Not yet diffed. |

## Nodes

- Nodes are **not nested**. Hierarchy comes from each node's `children` (list of ids) and `parent` (id).
- Ids are integers, assigned from `next_id`. In all examples every node is reachable from a page.
- Common keys: `id`, `name`, `type`, `parent`, `children`, `width`, `height`, `transform`, `fills`, `strokes`, `corners`, `effects`, `layout`, `child_layout`, `constraints`, `bound`.
- Types seen: `page`, `frame`, `text`, `vector`, `instance`, `rectangle`, `ellipse`, `component`, `componentSet`, `star`, `section`.
- `transform` is a six-number affine matrix; the last two numbers are the x and y position.
- Colors are `{r, g, b, a}` with each channel from 0 to 1.
- `bound` links a property to a variable (for example `"fill": "VariableID:9"`).
- `instance` nodes point to their component with `component` and list changed properties in `overrides`.
- Numbers can carry float noise (for example `8.000000000000002`). figdiff rounds to 4 decimals before comparing.

## What figdiff does with this

1. Builds a tree: document → pages → nodes, following `children`.
2. Compares nodes by id; every key except `id`, `name`, `type`, `children`, `parent` and `guid` is a compared property.
3. Reports added, removed, moved (different parent) and modified nodes.

## Still to find out

- [ ] **Are node ids stable when a file is saved again?** Needs FigCraft itself: open a file, save without changes, compare. Ids are sequential from `next_id`, so they are likely stable, but this is unverified.
- [ ] Do ids stay stable after rename, move, duplicate and undo?
- [ ] Is the order of `children` meaningful (layer order)? figdiff does not report reordering yet.
- [ ] How are variable values stored per mode, and how should variable changes be reported?
- [ ] What do `versions/` and `branches/` contain when present?
- [ ] How do overrides on instances interact with the component's own properties?

## How to contribute here

Unzip a small `.figcraft` file, look at `document.json`, and add what you find. Please only share files you have the right to share.

## Values FigCraft adds on save

Found by re-saving FigCraft's examples with `figcraft-cli convert` (FigCraft 0.17.0). figdiff ignores them (`src/parser/defaults.ts`) so that an older file and the same file saved by a newer FigCraft compare as equal:

| Old file | After re-save |
| --- | --- |
| page `guides: []` | the key is gone |
| `layout` without `content_align` | `layout.content_align: "auto"` on every auto layout |

Only values equal to the default are ignored.

## Compact form (FigCraft 0.20.0)

From FigCraft 0.20.0, `document.json` can use a compact form (FigCraft's `crates/format/src/compact`). Documents without repeated vectors or mirrored layers are written exactly as before, and the compact form is still document `version: 1`. figdiff turns it back into the full form before comparing (`src/parser/compact.ts`), so a file compares the same whichever FigCraft saved it:

| Compact form | Full form |
| --- | --- |
| A vector network used by more than one layer is stored once in a top-level `vectors` list; each layer has `vectorRef` (its index) | `network` on each vector layer |
| A layer that mirrors another (an instance's layers mirror its component's) is `"mirror": true` with `id`, `source`, `parent`, `children`, and only the fields that differ from the source layer | The whole layer, with `source` |
| A mirror whose kind differs from its source has `kind` (for example `{"type": "text", "characters": ...}`) or `vectorRef` | The kind's keys on the layer |

A mirror writes a field whenever it differs from its source, even at its default value (for example `visible: true` under a hidden source layer). The full form leaves defaults out, so figdiff drops them too. Older FigCraft releases, including the `figcraft-cli` that renders images, cannot read the compact form.

## Added in FigCraft 0.21.0

Found by reading FigCraft's source (`crates/doc/src/node.rs`, `crates/format/src/compact`) and by running the compatibility check. Still document `version: 1`, and re-saving an older file adds none of these.

| Key | What it is | In figdiff |
| --- | --- | --- |
| `guid` on a layer | A random token (32 hex digits) given to every new or copied layer. Layers from older files have none | Ignored |
| `plugin_data["figcraft.named"]` | `"1"` on a layer renamed by hand | Ignored; the new `name` is reported |
| `repeat`, `docs_url`, `markdown` on a layer | A group's repeat, a component's documentation link, a document frame's Markdown source | Compared like any other property |
| `plugin_data` on the document | Data plugins store for the whole file | Not compared |
