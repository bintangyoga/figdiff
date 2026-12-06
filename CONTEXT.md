# figdiff

figdiff compares versions of FigCraft design files so design changes can be reviewed like code, and gives coding agents rules for working with those files.

## Design files and changes

**Design file**:
A FigCraft `.figcraft` file kept in a repository.
_Avoid_: fig file, design (on its own)

**Design change**:
A change to a design file, reviewed in its own pull request or alongside code.

**Visible change**:
A change to code that alters what a person sees on a screen, page or component, however small (a label, a colour, a layout).
_Avoid_: UI change, frontend change

## Working with coding agents

**Design-first question**:
The question a coding agent asks once, before making a visible change that the design file does not already show, about which design route to take. It is a question, not a gate.

**Design route**:
The way a visible change is made: **Design first** (a design change is reviewed before the code is written), **Together** (the design change and the code in one pull request), or **Code only** (the design file is not updated, and the pull request says so).

## FigCraft versions

**Tested FigCraft version**:
The one FigCraft release that a figdiff release is tested with and installs by default. Users can choose another.
_Avoid_: pinned version, supported version, latest FigCraft
