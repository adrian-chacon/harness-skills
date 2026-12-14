---
name: harness-check
description: "Runs the harness check of the current repo and explains each problem in plain language with its fix, changing nothing. Use when the user says 'check the harness', 'is the harness OK?', 'why does check-harness fail?', or before delivering a change in a repo that has a harness."
license: MIT
compatibility: "Requires Node.js 18+ and git, and a repository already set up with the harness skill (scripts/check-harness.mjs)."
metadata:
  version: "1.3.0"
---

# Harness: run the check

Run `node scripts/check-harness.mjs` from the repo root and report its exit code (0 clean, 1 problems).

If the script is not in the repo, the repo has no harness: say so and point to the `harness` skill to set it up, or to `harness-audit` to see first what an agent is missing. Do not create anything.

For each problem, say in plain language what it means and how to fix it, in the owner's language. Change nothing unless asked.

## What a failure means

| The check says | Meaning | Fix |
|---|---|---|
| `AGENTS.md` missing | The repo has no harness (or the file was deleted) | Set it up with the `harness` skill; `harness-catchup` cannot start without it |
| `AGENTS.md` over 120 lines | The single source of rules is too long to be read | Move what belongs to one area down to its guide |
| `CLAUDE.md` first line / over 30 lines | It must only import `AGENTS.md` | First line `@AGENTS.md`; move rules to `AGENTS.md` |
| A copy of the rules outside the root | Two sources of rules will drift apart | Delete the copy |
| Repeats a rule already in another document | Same as above, one line at a time | Keep it in one place |
| Guide: missing `paths:` / glob matches no file | The guide would load always, or never | Add or correct the glob |
| Guide: over 60 lines / cites no spec / not in the table | Guides stay short, and each has a spec and a row in `AGENTS.md` | Move detail to the spec; create or cite the spec; add the row |
| `docs/specs/product.md` or `architecture.md` missing | Every repo has both, even if mostly "TBD" | Create it |
| Spec: missing `area`, `status` or `reviewed` | The front matter is how the spec is tracked | Add the key |
| Spec: marked `current` with undecided or inferred parts | It claims to be settled while saying it is not | Settle those lines with the owner, or set `status: draft` |
| Spec: marked `current` with an invariant that does not say how it is checked | Nobody can tell whether the rule is guarded by a test or only by hope | End each invariant with "(enforced by `path`)" or "(not enforced)", or set `status: draft` |
| Cites a path that does not exist / an absolute path | The document points nowhere, or only works on one machine | Correct the path; make it relative to the repo root |
| Mentions an instruction file that was deleted | A comment or document still sends the reader to a file the harness replaced | Repoint it to `AGENTS.md`, the area guide or the spec that holds that knowledge now |
| Has code and no guide covers it | An area was built without its guide and spec | Write them (`harness-area` skill), or declare the folder with `<!-- harness:no-guide path/ -->` in `AGENTS.md` |

A clean check means the harness is well-formed. It does not mean what is written is true. To measure that without changing anything, use `harness-audit`; to repair it, `harness-catchup`.
