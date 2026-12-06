# Design changes from Claude

Ask Claude for a design change and get a pull request back, with figdiff's list of changes and before/after images. Claude works in a [Claude Code](https://claude.com/claude-code) cloud session, so nothing runs on your computer and nothing needs hosting.

## How it works

1. You ask Claude for a change in a cloud session on your design repository (for example "make the Get started button green and rename it Start hiking").
2. When the session starts, a hook in the repository installs FigCraft's `figcraft-cli` from the official [FigCraft release](https://github.com/storytold/figcraft/releases), checked against the release's `sha256sums.txt`, and installs `figdiff`.
3. Claude finds the layers, changes them with `figcraft-cli run`, checks its own change with `figdiff --against`, and opens a pull request.
4. The [figdiff Action](action.md) comments on the pull request with the changes and the images. You review there, or on the [figdiff website](github.md) for public repositories.
5. Ask for revisions in the same session. Claude pushes to the same branch and the comment updates.

## Set up a design repository

In the root of your repository, run:

```sh
npx figdiff init
```

`figdiff init` comes with the next figdiff release. With figdiff 0.1.0, copy the files from [`examples/claude-designer`](../examples/claude-designer) instead (see below).

It writes these files:

| File | What it does |
| --- | --- |
| `.claude/settings.json` and `.claude/hooks/session-start.sh` | Install `figcraft-cli` and `figdiff` when a Claude Code cloud session starts (only in cloud sessions) |
| `AGENTS.md` | The rules for any coding agent (Claude, Codex, Cursor, Copilot and others that read `AGENTS.md`): ask "design first?" before building UI, edit `.figcraft` files so the diff stays readable, and open the pull request |
| `CLAUDE.md` | Points Claude at `AGENTS.md` with an `@AGENTS.md` import, plus a note on the cloud session hook |
| `.github/workflows/figdiff.yml` | The figdiff Action with images in the comment, pinned to the figdiff version that wrote it |

The rules live only in `AGENTS.md`, and `CLAUDE.md` imports them, so Claude and other agents follow the same text and there is one copy to edit.

Your own files are kept:

- An existing `AGENTS.md` or `CLAUDE.md` gets the figdiff section added at the end, between `<!-- figdiff:start … -->` and `<!-- figdiff:end -->` markers. Running `init` again does not add it twice.
- An existing `.claude/settings.json` gets the session hook added; your other settings stay as they are. If the file is not valid JSON, `init` stops and writes nothing.
- An existing hook script or workflow is skipped. `npx figdiff init --force` replaces them, and the figdiff sections of `AGENTS.md` and `CLAUDE.md`, with the template of the figdiff version you run. It never removes your other settings or text.
- If you set up a repository with an earlier `figdiff init`, run `npx figdiff init --force` to move the rules from `CLAUDE.md` to `AGENTS.md`.

Then commit the files and push them to your default branch. Sessions started after that use them.

The same files are in [`examples/claude-designer`](../examples/claude-designer) if you would rather copy them by hand.

The hook installs the FigCraft release that figdiff is tested with (`figdiff --figcraft-version`), the same one the Action renders with, so it moves up when figdiff does. To use another release, set `FIGCRAFT_VERSION` (for example `0.18.1`) in the cloud environment's variables.

## What the agent follows

The `AGENTS.md` in the template asks the coding agent to:

- before any visible change in code (a new screen, a layout, a colour, even a renamed button label), ask once which design route to take: **design first** in the `.figcraft` file, **together** with the code in one pull request, or **code only** (the pull request then says the design file was not updated). It is a question, not a gate. The agent does not ask when your repository's own instructions already set a route (for example "In this repository, always design first" in your `AGENTS.md`), when the request already says, when the change has no visible effect, when a bug fix brings the code back in line with the existing design (it names the frame it matched instead), or when no one can answer (then it takes code only). In a repository that only holds design files, every request is a design change;
- work on its own branch, one request per pull request;
- change layers in place (`node.set`, `text.set`) instead of deleting and redrawing them, because figdiff matches layers by their ids;
- check with `figdiff <file> --against origin/main` that every change was asked for, and look at an exported PNG before opening the pull request;
- commit only the `.figcraft` files it changed, and describe the change in plain words.

Edit `AGENTS.md` to add your own rules, such as which colours or components to use.

## Other coding agents

`AGENTS.md` is read by many coding agents, so the same rules work outside Claude. The session hook only runs in Claude Code cloud sessions; elsewhere, install figdiff from npm and `figcraft-cli` from the [FigCraft release](https://github.com/storytold/figcraft/releases). The agent checks for both and says so if they are missing; `figcraft-cli` is only needed for design work, so code only work goes on without it.

## Limits

- The cloud session must be able to reach `github.com` (for the FigCraft download) and the npm registry (for figdiff).
- Claude edits through FigCraft's command list (`figcraft-cli commands`). It cannot see the canvas while it works, only exported images.
- Repositories must be readable by the Action. For private repositories the figdiff website does not work yet; the comment in the pull request does.
