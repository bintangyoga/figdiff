# Each figdiff release installs one tested FigCraft version

figdiff used to install the newest FigCraft release wherever it needed `figcraft-cli` (the GitHub Action, the Claude Code session hook from `figdiff init`, the GitLab template). FigCraft is in alpha, and a new release can change the file format or how its download is packed: FigCraft 0.19.0 added a second file named `figcraft-cli` that our installers picked up by mistake. So each figdiff release now carries one FigCraft version it was tested with (`TESTED_FIGCRAFT_VERSION` in `src/figcraft-version.ts`, printed by `figdiff --figcraft-version`), and every installer asks the installed figdiff for it rather than storing its own copy, so a repository set up by `figdiff init` moves up when figdiff does. Users can still choose another release (`figcraft-version` input, `FIGCRAFT_VERSION` variable). The weekly compatibility check tests both the tested and the newest FigCraft and opens an issue when a newer one passes; moving up stays a person's decision, shipped in a figdiff release.

## Considered options

- **Always the newest release** (the old behaviour): no upkeep, but a FigCraft release can break every user at once, untested.
- **Each user pins their own version**: safe, but most users would never move up, and figdiff could not say which versions it supports.
- **Newest with a warning**: still installs untested releases; a warning in a CI log is easy to miss.
- **The version written into `action.yml` and the hook separately**: simpler, but the hook is copied into users' repositories, so they would stay on the old version until they ran `figdiff init --force` again.
