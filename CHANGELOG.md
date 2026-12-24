# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/), and the project uses [Semantic Versioning](https://semver.org/). Before 1.0, anything may change between releases.

## [Unreleased]

## [0.2.1] - 2026-12-25

### Changed

- The FigCraft release figdiff is tested with, and installs, is now 0.21.0 (was 0.19.0). `figcraft-cli` 0.19.0 cannot read files saved by FigCraft 0.20.0 or later, so the GitHub Action, the Claude Code session hook and the GitLab template could not make before/after images of them. The compatibility check now also renders a frame of every example before and after a re-save.

### Fixed

- Files saved by FigCraft 0.20.0 and later compare correctly. FigCraft 0.20.0 can save `.figcraft` files in a compact form, with repeated vector networks in a shared table and an instance's layers stored as differences from the component's. figdiff now reads that form the same as the full one, so re-saving a file with a newer FigCraft no longer shows vectors and instance layers as changed. See [format notes](docs/format-notes.md#compact-form-figcraft-0200).
- What FigCraft 0.21.0 notes on a layer for itself is not listed as a design change: the random token of a new or copied layer (`guid`), and the mark on a layer renamed by hand (`figcraft.named` in `plugin_data`). The new name is still reported.
- `--markdown` puts every text that comes from the design file (property names, layer types and token details, not only layer names and values) in code spans, so backticks and Markdown punctuation show as they are. Thanks to sanketpatel32 (#20).

## [0.2.0] - 2026-12-06

### Added

- A template for design repositories where Claude makes design changes in a Claude Code cloud session and opens pull requests: a session hook that installs `figcraft-cli` from the official FigCraft release (checksum checked) and figdiff, rules for coding agents, and the Action workflow. See [Design changes from Claude](docs/claude-designer.md).
- `figdiff init` writes that template into a repository: the session hook, the Claude settings, the Action workflow (pinned to the figdiff version), and the figdiff rules in `AGENTS.md`, so coding agents other than Claude follow them too. The rules live only in `AGENTS.md`; the figdiff section of `CLAUDE.md` imports it with `@AGENTS.md` and keeps a note on the Claude Code session hook. `init` keeps existing files, adds the figdiff section to an existing `AGENTS.md` or `CLAUDE.md` only once, and adds the hook to existing Claude settings. `--force` updates figdiff's own files and sections. Repositories that copied the template from `examples/claude-designer` before this release get the new layout with `npx figdiff init --force`.
- The rules ask the agent, before any visible change in code (even a renamed button label), which design route to take: design first in the `.figcraft` file, design and code together in one pull request, or code only. It is a question, not a gate: it is skipped when the repository's own instructions already set a route, when the request already says, when the change has no visible effect, when a bug fix brings the code back in line with the design (the pull request names the frame instead), or when no one can answer (code only). Missing `figcraft-cli` stops only design work, not code only work.
- Each figdiff release is tested with one FigCraft release, now 0.19.0, and installs that one: the GitHub Action (with `images: true`), the Claude Code session hook from `figdiff init` and the GitLab CI template ask the installed figdiff with the new `figdiff --figcraft-version`. Before, they took the newest FigCraft release, and with figdiff 0.1.0 they still do. Choose another release with the Action's new `figcraft-version` input or the `FIGCRAFT_VERSION` variable. The weekly compatibility check now tests both the tested and the newest FigCraft, and opens an issue when a newer one passes. Why: [docs/adr/0001-tested-figcraft-version.md](docs/adr/0001-tested-figcraft-version.md).
- A GitLab CI template that keeps one note with the design changes on each merge request, with HTML reports as job artifacts and, optionally, before/after pictures uploaded to the project. It is pinned to figdiff 0.2.0 and also works with 0.1.0. See the [GitLab CI guide](docs/gitlab.md).
- `CONTEXT.md`, a short glossary of figdiff's terms (design file, visible change, design-first question, design route, tested FigCraft version).
- The website tells search engines and AI assistants what figdiff is: structured data (the app, its source code, the FAQ and, on docs pages, the article and its breadcrumb), `llms.txt` and `llms-full.txt`, every docs page as Markdown (for example `/docs/cli.md`), a `robots.txt` that names the main AI crawlers as welcome, and a sitemap with the date each page last changed. Two new questions in the FAQ: what figdiff does and how to install it.
- The website's home page takes a GitHub link: paste or drop a repository, pull request, compare or `.figcraft` file address and it opens that design on the `/gh/` page. Links it cannot open (an issue, a commit, a gist, a GitLab or other site) get a message saying what works instead.
- The npm package's home page is now the website, with more keywords.

### Changed

- `figdiff --help` no longer calls figdiff "pre-alpha".
- The website has a new look: white and glass buttons, headings and accents in a gradient of the diff colours (green, orange, red), thin moving lines behind the hero and the closing section, a "Why figdiff" section where you drag a line between a design review in screenshots and the same change read by figdiff, a row of the tools figdiff works with, a cream "Built for review" panel and a phone where the Claude chat plays itself. On a phone, the four steps now show each number beside its text. The `figdiff init` card no longer says "Coming in the next release", because 0.2.0 has it. The "Without figdiff" and "With figdiff" labels stay on their own side of the line, the four "Under the hood" cards have larger icons, and the code in the Claude chat wraps with its sentence.
- The `/gh/` page says why it cannot show a design diff and what to do next: a missing pull request, branch or file (or a private repository), a pull request or comparison with no `.figcraft` file, a Git LFS file, a file that is not a FigCraft file, an empty repository, GitHub errors and network failures. Failed pages offer Try again, Open on GitHub and a box for another link.

### Fixed

- figcraft-cli is found again with FigCraft 0.19.0, whose download also holds a shell completion file named `figcraft-cli`. The Action (`images: true`), the Claude Code session hook, the GitLab CI template and the weekly compatibility check now take only `bin/figcraft-cli`, and the Action and the check no longer download the FigCraft server package as well.

## [0.1.0] - 2026-11-28

First stable release. It has the same code as 0.1.0-alpha.10 and is published under the `latest` tag, so `npx figdiff` installs it.

## [0.1.0-alpha.10] - 2026-11-27

### Changed

- When a text's words change, a layer name that just follows the words is no longer listed as a separate change, and the width, height or position that changed with it is marked "follows the text" (`derived: true` in the JSON).
- The website says clearly, below the results, that images need figcraft-cli, and the command line guide explains how to install it.

### Added

- Look at designs on GitHub from the website: `/gh/<owner>/<repo>`, `/blob/`, `/compare/` and `/pull/` addresses for public repositories. The browser reads the files from GitHub, lists the changes and draws wireframes with the changed layers outlined. See [Designs on GitHub](docs/github.md).
- With `images` and `host-images`, the Action also saves a `manifest.json` next to the pictures, and the website's `/gh/<owner>/<repo>/pull/<number>` page shows those before, after and difference pictures instead of wireframes.
- Instances are shown with the name of their component, and a swap within a component set is reported as a variant change.
- A change inside a component says how many instances use it.
- HTML reports with images list the changes next to the images and outline a change on the image when you click it. Images rendered with `--scale 2` are shown at their real size.

## [0.1.0-alpha.9] - 2026-11-11

### Added

- Node matching fallback: nodes whose id changed between versions are paired by type and path of names, when the pairing is unambiguous. `--strict-ids` turns it off.
- `--markdown` prints the report as Markdown (also `markdown` in the browser result and `formatMarkdown` in the library).
- A variable whose value points at another variable is shown as `alias of <name>`.

## [0.1.0-alpha.8] - 2026-11-10

### Fixed

- `--tolerance` no longer hides colour, opacity or radius changes. It applies only to width, height and position (the translation part of the transform).

### Added

- A browser entry point, `compareFigcraft(before, after)`, that works on bytes with no file system. It powers the in-browser diff on the website.
- A website with a landing page, an in-browser diff check and these docs. See `site/` and `npm run build:site`.

## [0.1.0-alpha.7] - 2026-11-10

### Fixed

- An empty `guides` list and `layout.content_align: "auto"` are ignored. FigCraft adds them when it saves a file again, so every re-saved file used to show many false changes.

### Added

- `--tolerance <number>` (and the Action input `tolerance`): changes of up to this size to a node's width, height and position are ignored, so sub-pixel shifts after FigCraft re-measures text are not reported. Off by default. Colors, opacity, radii, variables and styles are always compared exactly.
- A compatibility check (`scripts/compat-check.mjs`, workflow "Compatibility") that runs FigCraft's real `figcraft-cli` over its example files to check that node ids stay stable and re-saving adds no noise. Weekly and on demand.

## [0.1.0-alpha.6] - 2026-11-10

### Added

- Variables, variable collections and styles are compared (matched by id; variable values per mode name). They appear in a "Variables and styles" section in the text and HTML output, in a new `tokens` array in `--json`, and as "token changes" in the summary. `--exit-code` counts them.
- Performance test with a 10,000-node document; guides for the CLI and the Action; compatibility table.

## [0.1.0-alpha.5] - 2026-11-10

### Added

- Action inputs `host-images` and `assets-branch`: with `images`, the comment shows before, after and difference images per changed frame. They are committed to a branch (default `figdiff-assets`) through the GitHub API and need `contents: write`. If the token cannot write, the comment is posted without images.

## [0.1.0-alpha.4] - 2026-11-09

### Changed

- When `figcraft-cli` fails to render a frame, the warning now includes what it printed (first line of stderr).

## [0.1.0-alpha.3] - 2026-11-09

### Added

- `--scale <number>` (with `--images`): render scale for the images.
- Action inputs `images` (experimental: downloads `figcraft-cli` from the latest FigCraft release and puts before/after images in the HTML reports) and `scale`. Renderer warnings appear in the job log.

## [0.1.0-alpha.2] - 2026-11-09

### Added

- GitHub Action (`action.yml`): on pull requests, compares every changed `.figcraft` file with its base version and posts a single comment that is updated on each push. HTML reports are uploaded as the `figdiff-reports` artifact. Inputs: `files`, `comment`, `max-files`, `upload-reports`, `report-dir`, `version`, `token`. Example workflow in `examples/figdiff.yml`.
- `figdiff-action` binary used by the Action.
- Images in the comment are not included yet.

### Fixed

- `action.yml` was invalid YAML (an unquoted colon); GitHub could not load it.
- A clear error when the installed `figdiff` version does not include the Action.

## [0.1.0-alpha.1] - 2026-11-09

### Added

- `--html <file>`: writes a self-contained HTML report of the changes, with filters by kind, color swatches, and light and dark mode.
- `--images` (with `--html`): renders every changed frame in both files through FigCraft's `figcraft-cli`, compares them pixel by pixel, and embeds a before/after swipe slider, a difference view and the share of changed pixels. Experimental: not yet verified against the real `figcraft-cli`. Use `--figcraft-cli <path>` or `FIGCRAFT_CLI` to point to it.
- Frames that exist in only one version are shown on their own. If `figcraft-cli` is missing, the report is still written without images.
- `--against <revision>`: compare one file with its version at a git revision (branch, tag or commit).
- "Side by side" view in the HTML report, next to the swipe slider and the difference view.
- Dependency-free PNG decoder and encoder, checked pixel for pixel against real FigCraft thumbnails.

## [0.1.0-alpha.0] - 2026-11-09

First pre-alpha release.

### Added

- `figdiff <before.figcraft> <after.figcraft>`: compares two FigCraft files and prints what changed, grouped by page and top-level frame, with a summary line.
- Detection of added, removed, moved and modified nodes, and of changed layer order.
- Colors shown as hex, gradients in short form, floating point noise ignored.
- `--json` output and `--exit-code` for use in scripts and CI.
- Documentation of the `.figcraft` format in `docs/format-notes.md`.

### Known limitations

- Nodes are matched by id only. Whether ids stay stable across saves in FigCraft is not yet verified.
- No visual diff, HTML report or GitHub Action yet (see the roadmap in the README).
- Variables, styles and comments are not compared.
