# Compatibility

figdiff reads FigCraft's `.figcraft` format, which is still evolving. This table records what has actually been tested. Please report anything else that works or breaks.

Each figdiff release is tested with one FigCraft release, and installs that one wherever it installs `figcraft-cli` (the Action, the Claude Code session hook, the GitLab template). `figdiff --figcraft-version` prints it. You can choose another with the Action's `figcraft-version` input or the `FIGCRAFT_VERSION` variable. The weekly check tests the tested release and the newest one, and opens an issue when a newer FigCraft passes. Why: [ADR 0001](../docs/adr/0001-tested-figcraft-version.md).

| FigCraft | Document `version` | Parsing and diff | Image rendering (`figcraft-cli`) | Notes |
| --- | --- | --- | --- | --- |
| 0.21.0 | 1 (compact form) | From figdiff 0.2.1. Passes the compatibility check on all 5 FigCraft examples (ids stable, no noise on re-save) | A frame of each example renders the same before and after a re-save (checked by the compatibility check, not by eye) | **Tested version** of figdiff 0.2.1. Adds a token (`guid`) to new layers and a mark to renamed ones, which figdiff ignores, see [format-notes.md](format-notes.md#added-in-figcraft-0210) |
| 0.20.0 | 1 (compact form) | From figdiff 0.2.1. Passes the compatibility check on all 5 FigCraft examples | `figcraft-cli` 0.19.0 and older cannot read files saved by 0.20.0 | Saves repeated vectors and mirrored instance layers in a compact form, see [format-notes.md](format-notes.md#compact-form-figcraft-0200). figdiff 0.2.0 and older report noise (vectors and instance layers changed) when comparing a file saved by 0.19.0 with the same file saved by 0.20.0 |
| 0.19.0 | 1 | Passes the compatibility check on all 5 FigCraft examples (ids stable, no noise on re-save) | Not checked by eye | Tested version of figdiff 0.2.0. Its download also holds a shell completion file named `figcraft-cli`; figdiff takes `bin/figcraft-cli` |
| 0.18.1 | 1 | Passes the compatibility check on all 5 FigCraft examples | Used by Claude Code cloud sessions since Nov 2026 | |
| 0.17.0 | 1 | Passes the weekly [compatibility check](../.github/workflows/compat.yml) on all 5 FigCraft examples (ids stable, no noise on re-save) | Tested in CI on the Ridgeline onboarding example | Images checked by eye on one file |
| older / newer | | Not tested | Not tested | |

## What "tested" means

- **Parsing and diff**: the example files from FigCraft's repository parse, and pairs of them (with edits) produce the expected changes. The automated tests also use generated documents, including a 10,000-node file.
- **Image rendering**: the Action downloaded `figcraft-cli` from the FigCraft release and rendered the changed frames of a modified example.

## Node ids across saves

figdiff matches nodes by id, so this was the biggest open question. `scripts/compat-check.mjs` (run by the Compatibility workflow weekly, on demand, and when the parser changes) takes FigCraft's own examples and, using the real `figcraft-cli`:

1. re-saves each file with `figcraft-cli convert` and checks that figdiff reports nothing, and
2. renames one node with `figcraft-cli run` and checks that the rename is reported and nothing is added, removed or moved, and
3. renders the first frame of the file and of its re-saved copy with `figcraft-cli export` and checks that the images are the same.

Result with FigCraft 0.17.0: ids are kept in all 5 example files. Re-saving does add defaults, which figdiff ignores (see "Values FigCraft adds on save" in [format-notes.md](format-notes.md)). Applying an edit headlessly re-measures text and auto layout, which can move sizes by a fraction of a pixel; those show up as extra property changes (see the open issue about a size tolerance).

This tests FigCraft's engine through its CLI. Saving from the desktop app has not been checked.

## Not verified yet

- Saving from the FigCraft desktop app (as opposed to `figcraft-cli`). If you can save one design twice with a small change and run `figdiff` on the two files, please share what you see in an issue.
- Files with `images/`, `versions/`, `branches/` or `library/` entries.
