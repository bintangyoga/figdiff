# Design files in this repository: notes for Claude

The rules for the `.figcraft` design files, including asking "design first?" before you build UI, are in `AGENTS.md`, shared with other coding agents:

@AGENTS.md

In a Claude Code cloud session, `.claude/hooks/session-start.sh` installs `figcraft-cli` and `figdiff` when the session starts and puts them on the `PATH`. If `figcraft-cli --version` fails, say so and stop any design work; code only work does not need it.
