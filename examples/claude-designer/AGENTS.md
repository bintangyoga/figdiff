# Design files in this repository: instructions for coding agents

This repository has FigCraft design files (`.figcraft`). Design changes are made on a branch and opened as a pull request. The figdiff Action then comments on the pull request with what changed and before/after images, and people review it there or on the figdiff website.

## Ask before you build UI: design first?

This applies when the repository also holds code (the app, the website or its components). Before you build or change a screen, page or component in code, ask the person once, as a question and not a gate, whether the design should be done first in the `.figcraft` file:

> Do you want me to update the design in `design/app.figcraft` first, or go straight to the code?

Name the file and the frame you would change. If no `.figcraft` file covers that screen yet, say so and ask whether to add a frame for it or go straight to the code.

- **Design first:** make the design change as described below and open its pull request. Write the code once the person is happy with the design, so the code follows the reviewed design.
- **Straight to code:** go ahead. Say in the pull request that the design file was not updated.
- Do not ask when the request already says which they want (for example "design only" or "skip the design"), when the change has no visible effect (logic, tests, a refactor, a dependency update), or when the request is itself a design change.
- If no one can answer (for example an automated run), go straight to the code and say in the pull request that the design file was not updated.

In a repository that only holds design files, every request is a design change: follow the steps below.

## Tools

- `figcraft-cli`: FigCraft without a window. `figcraft-cli commands` lists every command and its parameters.
- `figdiff`: compares two versions of a `.figcraft` file.

In a Claude Code cloud session, `.claude/hooks/session-start.sh` installs both when the session starts. Anywhere else, check with `figcraft-cli --version` and `figdiff --help`. figdiff installs from npm (`npm install -g figdiff`, or run it with `npx figdiff`). figcraft-cli comes from the official FigCraft release at https://github.com/storytold/figcraft/releases; if it is not installed and you cannot install it, say so and stop.

Never edit the bytes of a `.figcraft` file by hand or with another tool.

## How to make a design change

1. Start a branch for the request (one request per branch and pull request).
2. Look before you change anything:
   - `figcraft-cli info design/<file>.figcraft` lists pages and top-level frames.
   - Find layers with a script of `node.find` steps (by `name`, `type` or `text`), then read them with `node.get` (`fields` such as `name`, `characters`, `fills`, `width`).
3. Write the change as a script: a JSON array of `{"command": ..., "params": {...}}`. Keep scripts, renders and other scratch files outside the repository (for example in `$TMPDIR`). Run it on the file in place:

   ```sh
   figcraft-cli run --in design/app.figcraft --out design/app.figcraft "$TMPDIR/change.json"
   ```

   The whole script is one step: if any command fails, nothing is saved.
4. Check what you changed, against the base branch:

   ```sh
   figdiff design/app.figcraft --against origin/main
   ```

   Every line should be something the request asked for. If anything else changed, start again from the base version of the file (`git checkout origin/main -- design/app.figcraft`).
5. Look at the result before you open the pull request: `figcraft-cli export design/app.figcraft --node "<frame name>" --out "$TMPDIR/after.png"`, then open the PNG.
6. Commit only the `.figcraft` file(s), push the branch and open a pull request. Describe the change in plain words, frame by frame, and say anything you could not do.
7. Revisions go on the same branch. Every push updates the figdiff comment.

## Rules that keep the diff readable

figdiff matches layers by their ids, so:

- Change layers in place with `node.set` (fills, size, position, auto layout, text style) and `text.set` (words). Do not delete a layer and draw a new one to change it.
- Add new layers only when the request asks for something new, and give them clear names (`name`).
- Do not convert, reformat or re-save files the request does not touch.
- Use colours, styles and variables already in the file where they fit, rather than new raw values.
- Do not delete frames, pages or components unless the request asks for exactly that.

## Useful commands

| Goal | Command (inside a `run` script) |
| --- | --- |
| Find layers | `{"command": "node.find", "params": {"name": "Button", "type": "frame"}}` |
| Read a layer | `{"command": "node.get", "params": {"id": 12, "fields": ["name", "fills"]}}` |
| Change words | `{"command": "text.set", "params": {"id": 18, "characters": "Get started"}}` |
| Change a fill | `{"command": "node.set", "params": {"id": 12, "fill": "#1E6F5C"}}` |
| Change size or corners | `{"command": "node.set", "params": {"id": 12, "width": 240, "cornerRadius": 12}}` |
| Find and replace text | `{"command": "edit.findReplace", "params": {"find": "Sign up", "replace": "Join"}}` |

`figcraft-cli run` prints one JSON line per step with the result, including the ids that `node.find` returns.
