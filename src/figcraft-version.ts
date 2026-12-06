/**
 * The FigCraft release this figdiff release is tested with. The GitHub Action, the
 * Claude Code session hook from `figdiff init` and the GitLab CI template install this
 * version of figcraft-cli unless told otherwise (see docs/adr/0001-tested-figcraft-version.md).
 * The weekly compatibility check tests it and the newest FigCraft release.
 */
export const TESTED_FIGCRAFT_VERSION = "0.19.0";
