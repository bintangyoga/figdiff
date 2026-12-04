# Designs on GitHub

Open a design, or the changes in a pull request, from any public GitHub repository on the figdiff website. Your browser reads the files straight from GitHub. figdiff does not upload, store or log them.

## Addresses

Put `figdiff.bintangyoga.dev/gh/` in front of the path of a GitHub address, or paste or drop the GitHub address in the box on the [home page](https://figdiff.bintangyoga.dev/) or the [start page](https://figdiff.bintangyoga.dev/gh/).

When a design diff cannot be shown, the page says why: the pull request, branch or file was not found (or the repository is private), nothing in it is a `.figcraft` file, the file is stored with Git LFS or is not a FigCraft file, or GitHub could not be reached. It then offers Try again, a link to the same place on GitHub and a box for another link.

| Address | What you see |
| --- | --- |
| `/gh/<owner>/<repo>` | The `.figcraft` files at the default branch |
| `/gh/<owner>/<repo>/tree/<ref>` | The same at a branch, tag or commit |
| `/gh/<owner>/<repo>/blob/<ref>/<path>` | One design, as wireframes. Use `?ref=` when the branch name contains a slash |
| `/gh/<owner>/<repo>/compare/<base>...<head>` | What changed in every `.figcraft` file between two versions |
| `/gh/<owner>/<repo>/pull/<number>` | What changed in the designs of a pull request |

## What it shows

For each changed design: the list of changes, the same one `figdiff` prints, and wireframes of the frames that changed, with the changed layers outlined in orange.

The wireframes are drawn from the file alone: boxes, outlines and text, without fonts, images or effects. They show where things are, not what the design looks like. For real pictures, use the [GitHub Action](/docs/action/), which renders the frames with FigCraft's own renderer.

## Pictures

For a pull request, the page shows real before, after and difference pictures when the repository's workflow saves them. Add `images: true` and `host-images: true` to the [GitHub Action](/docs/action/) (it needs `contents: write`):

```yaml
- uses: bintangyoga/figdiff@main
  with:
    images: true
    host-images: true
```

The Action renders the frames with FigCraft's own renderer and commits them, with a small `manifest.json`, to the `figdiff-assets` branch. The page reads that file and loads the pictures from `raw.githubusercontent.com`, which does not count against the 60 requests an hour. If the branch has another name, add `?assets=<branch>` to the address. Without these pictures the page draws wireframes.

## Limits

- **Public repositories only.** Private repositories need a login, which is planned.
- **60 requests an hour.** GitHub allows that many without logging in, per address. A pull request with one changed design uses about four.
- **File size.** Files over 25 MB are not read in the browser.
- **Only `.figcraft` files.** Other files in a pull request are ignored.

## Privacy

The page loads from figdiff's website and then talks to `api.github.com` and `raw.githubusercontent.com` only. figdiff sets no cookies and keeps no accounts. The address you open is not sent to figdiff's server, except as the page you asked for.
