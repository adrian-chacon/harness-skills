---
name: harness-audit
description: "Measures how well a repository supports a coding agent and reports it, changing nothing: which areas have no guide and how much code an agent must read to learn them, whether the written guides and specs still match the code, which rules live only in comments, and how many decisions are still open. Works on repos with or without a harness. Use when the user says 'audit the harness', 'how ready is this repo for agents?', 'what is the agent missing here?', 'give this repo a checkup', or asks why agents keep getting an area wrong."
license: MIT
compatibility: "Requires Node.js 18+. Uses git history when the repository has it; works without it."
metadata:
  version: "1.3.0"
---

# Harness: audit

A read-only report on one question: **how blind is an agent working in this repo, and what would help most?**

It does not review code quality, bugs or security; that is a code audit. It changes no file. Fixing is done afterwards with the `harness`, `harness-area` or `harness-catchup` skills.

## 1. Measure

Run the script and keep its JSON output; every number in the report comes from it, so two runs give the same numbers.

- If the repo has `scripts/check-harness.mjs` and it accepts `--audit`: `node scripts/check-harness.mjs --audit`
- Otherwise, from this skill's folder: `node scripts/check-harness.mjs --audit --root <repo root>`

| Field | Meaning |
|---|---|
| `hasHarness` | `AGENTS.md` exists |
| `git` | `null` when there is no version control; otherwise the number of commits |
| `alwaysLoaded` | lines of `AGENTS.md` and `CLAUDE.md`: what every conversation pays for |
| `otherInstructionFiles` | rule files outside the harness (`CLAUDE.md` without `AGENTS.md`, `AGENT.md`, Cursor or Copilot rules…) |
| `checkProblems` | what the harness check reports (`null` without a harness) |
| `areas[]` | per folder with code: files, lines, its `guides` and `specs`, `linesToLearn`, `history`. `./` is code sitting in the repo root |
| `areas[].linesToLearn` | what an agent reads to learn the area: its guides and specs if it has any, otherwise all of its code |
| `areas[].history` | commits, last change, `correctionCommits`, `commitsSinceSpecReview`; `null` without git |

## 2. Read what the script cannot

The script counts. It cannot tell whether a sentence is true. For that, read code.

**Truth of what is written.** Take `AGENTS.md`, every guide and spec, and every file in `otherInstructionFiles`. A claim is one sentence or table row that the code can prove right or wrong. In each document check against the code:

- every invariant ("never", "always", "no component does X"), by searching for a counterexample;
- every number, range, limit and version;
- every command;
- and 5 other concrete claims (file paths, names, behaviours), 10 if the document is over 100 lines.

While reading, also note every value copied from code that is true today (it is the next line to go false) and every invariant with no check marker ("(enforced by …)" or "(not enforced)"). They are not false: they go under "Do next", as work for `harness-catchup`.

Invariants and numbers are checked in full because that is where a document goes wrong without anyone noticing. Start with documents whose areas have `commitsSinceSpecReview` above zero. Record each claim as **true**, **false**, or **not checkable** from the repo (external services, account settings); not-checkable claims are counted apart and never make a grade worse. A document that covers several areas is checked once and its result applies to all of them.

**Rules that are not written.** In every area, with or without a guide, look in code and tests for rules an agent would need and no document states: comments that say must, never, always, do not, only, careful (and their equivalents in the repo's language), assertions that guard an invariant, test names that describe a rule. Up to 5 per area, the ones whose violation would break something.

**Knowledge lost in a migration.** If git history shows instruction files that the harness replaced (the script reports mentions of them as problems, and `git log --diff-filter=D --name-only` lists them), read their last version with `git show <commit>^:<file>` and list what an agent needs from them that is in no current document. Report it under its own heading, most consequential first.

**Folders the script did not list.** If a folder clearly holds part of the product and is missing from `areas[]`, say so in the report instead of ignoring it.

Do not run builds, tests or anything that writes. Do not read `.env*` files or credential folders.

## 3. Grade each area

Apply these rules as written; do not soften them.

**Repo with a harness**

| Grade | When |
|---|---|
| **Red** | No guide (and not declared guide-less); or a checked claim in its guide or spec is false; or `checkProblems` names its guide or spec |
| **Yellow** | None of the above, and at least one of: a spec is `draft`; `commitsSinceSpecReview` is above zero; an unwritten rule was found |
| **Green** | Guide and spec, spec `current`, every checked claim true, no commits since the review, no unwritten rule |

**Repo without a harness**

| Grade | When |
|---|---|
| **Red** | No instruction file describes the area, or what one says about it is false |
| **Yellow** | An instruction file describes it and what it says is true. It is still outside a harness: nothing loads it by area and nothing checks it |

No overall score: one number would claim a precision this report does not have.

## 4. Report

In the owner's language, in this order. Keep it to one screen; detail goes under an area only when it is red or yellow.

```
# Harness audit: <repo>

**In one line:** <what an agent is missing most>

## The numbers
- Harness: yes | no
- Version control: <N> commits | none
- Always loaded: <N> lines
- Areas with code: <N>, of which <N> without a guide (<lines> lines an agent reads blind)
- Specs: <N> current, <N> draft; <N> open markers ("TBD", "(inferred)")
- Claims checked: <N> = <N> true + <N> false + <N> not checkable

## By area
| Area | Grade | Lines to learn it | Why |
(one row per area; "Why" quotes the rule from step 3 that set the grade)

## What is false
<document: claim → what the code shows (file:line). Omit the section if none.>

## Lost in the migration
<what the replaced instruction files said that no current document says: item, where it was, whether the code confirms it. Omit if none or if nothing was migrated.>

## Rules that live only in the code
<area: the rule (file:line). Omit if none.>

## Signals from history
<areas with the most correction commits; current specs with commits since their review. Say these are hints, not measurements.>

## Not measured
<folders the script did not list, claims that were not checkable, anything skipped.>

## Do next
<up to 5 actions, most valuable first, each naming the skill that does it: harness, harness-area or harness-catchup.>
```

Special cases:

- **No harness.** Say so first. List the areas by `codeLines`, largest first. If `otherInstructionFiles` exist, say what they cover and what they leave out: that knowledge is the starting material for the `harness` skill, which is the first action to recommend.
- **No version control.** State it as a finding of its own: nothing an agent changes can be recovered or traced, and there is no history to learn from. Omit "Signals from history".
- **A harness plus other instruction files.** Name them: two sources of rules drift apart.

## What this report is not

- The history signals are a proxy. How often an agent actually re-read or redid work lives in each tool's conversations, which this skill cannot see.
- Outside invariants, numbers and commands, claims are sampled: green means nothing checked was false, not that every sentence is true.
