---
name: harness
description: "Sets up a repository's agent harness from scratch: AGENTS.md as the single source of rules, a CLAUDE.md that imports it, base specs, a pending folder and a check script that guards them. Use when the user starts a new or empty repo, or says 'set up the harness', 'prepare this repo for agents', 'create the AGENTS.md', 'create the CLAUDE.md' or 'make this repo ready for agent work', even if they never say 'harness'. Works with any stack."
license: MIT
compatibility: "Requires Node.js 18+ and git in the repository. Per-area guides in .claude/rules/ load by path in Claude Code; other agents read them from the table in AGENTS.md."
metadata:
  version: "1.3.0"
---

# Harness: set up a repository for agents

A harness is what an agent reads before working in a repo. This skill creates it minimal; it then grows together with the code (sibling skills: `harness-area` for a newly built area, `harness-catchup` to repair a repo that already has code, `harness-audit` to measure without changing anything, `harness-check` to run the check).

## The rule that outranks everything else

**A new repo has almost no information, so the harness is born almost empty. It is filled from two sources only: what the owner said and what is already built.**

A made-up spec is worse than an empty one: the next agent reads it as truth and designs on top of something nobody decided. So:

- What nobody decided is written literally **"TBD"**. Do not complete it with the stack's usual choice, with best practices, or with what the owner "surely" wants.
- What you deduce from reading the repo, and the owner did not confirm, ends with **"(inferred)"**. A command nobody gave you and you did not see run is an inference too.
- Use exactly those two markers, not a synonym ("proposal", "not measured", "pending"): the check only recognises them.
- Do not copy into a guide or spec a value that lives in code (numbers, ranges, limits, lists, versions): name the file or constant that holds it. A copied value is true only until the next edit.
- A spec carrying either marker stays `status: draft`. The check rejects a `current` spec that has them, and only the owner moves a spec to `current`.
- When unsure whether to write something or leave it "TBD", leave it "TBD" and tell the owner in the report.

Nothing in the harness belongs to any particular project: names, stack, commands, environments and areas come from the owner's answers and from the repo.

**Language.** The templates are in English. Write the generated files in the language the owner chose for the repo, translating as you go, markers included (Spanish: «Por decidir», «(inferido)»; the check accepts both pairs). File names, front-matter keys (`area`, `status`, `reviewed`, `paths`) and their values (`draft`, `current`) stay in English, because the check reads them.

## Before starting

- If the repo already has agent instructions in another format (`CLAUDE.md`, `AGENT.md`, `AGENTS.md`, Cursor or Copilot rules), this is a migration: follow "Migrating existing instructions" below before generating anything.
- If `scripts/check-harness.mjs` already exists, the repo has a harness: this skill has nothing to create. Use `harness-area`, `harness-catchup` or `harness-check`.

## Migrating existing instructions

Old instruction files hold what nobody will remember to ask for: how to diagnose a failure, which settings live outside the repo, traps that cost someone a day. A migration that summarises them loses exactly that. So:

1. **Inventory before writing.** Read every existing instruction file in full and list each distinct item: rule, trap, command, decision, external setting, diagnostic step, pending task. Give each one a destination: `AGENTS.md`, an area guide, a spec, `docs/pending/`, or "dropped" with its reason (history, a duplicate of what the code states, or obsolete, and obsolete means you checked the code).
2. **Old documents are evidence, not the owner's word.** Check each claim you carry over against the code. Confirmed: write it plainly. Contradicted by the code: do not carry it; report it as a conflict. Not confirmed and not contradicted: carry it with "(inferred)". A migrated harness with no "(inferred)" at all means this step was skipped.
3. **Knowledge that lives nowhere in the code is kept in full**: settings of external services (DNS records, account and container names), the constants a config file must define, how to diagnose and verify something by hand, what to check after a deploy. It goes in `docs/specs/operations.md` (same front matter as any spec). The rule against copying values does not apply here: these values have no file to point to. Secrets are never written; say where they live.
4. **Traps explained only in the old file or in a code comment** go to the guide of their area, one line each.
5. **Show the owner the inventory**, the dropped items first, and wait for the OK before replacing or deleting an old file.
6. **After replacing**, search the whole repo for mentions of the files you removed or rewrote (comments, docs, tests, scripts), section references included, and repoint each one. The check fails on mentions of a deleted file; a reference to a section that no longer exists it cannot see.

## 1. Look before asking

List what is there: root files, manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `Gemfile`, `composer.json`, `Makefile`…), CI, branches, README. What the repo already answers is not asked.

## 2. Ask what is missing, in one batch

These seven. If the request already answers one, do not ask it again. "I don't know yet" is a valid answer and becomes "TBD".

1. **What the product is and what it is not.** One or two sentences each.
2. **Stack and the command that validates the repo** (the one that runs lint, tests and build). If you do not recognise the stack or there is no command, ask which it is; do not assume `npm`.
3. **Environments:** which exist (local, staging, production), which branch feeds each and how it is published.
4. **Who approves what:** push, PR, merge and deploy.
5. **Language** of the repo content and of replies.
6. **Areas that already exist** (with code), and which of them are still being prototyped. Planned ones do not count yet.
7. **Canary:** whether every reply should start with a fixed word (it reveals when the agent has lost its instructions), and which word. With no answer, leave the canary out and mention it in the report.

## 3. Generate the minimum

| File in the repo | Comes from this skill | Notes |
|---|---|---|
| `AGENTS.md` | `assets/AGENTS.md` | Fill the `{{…}}` and remove the instructions inside braces. The guides table keeps only its header when no area has code. |
| `CLAUDE.md` | `assets/CLAUDE.md` | Same content, translated; the first line stays `@AGENTS.md`. |
| `docs/specs/product.md` | `assets/spec-product.md` | In the owner's words. |
| `docs/specs/architecture.md` | `assets/spec-architecture.md` | Only folders that exist today. |
| `docs/pending/README.md` | `assets/pending-README.md` | Same content, translated. |
| `scripts/check-harness.mjs` | `scripts/check-harness.mjs` | Exact copy; do not rewrite it. |

- `reviewed:` in a spec is the date it was last written (today, when you create it).
- If a file `preferences.local.md` sits next to this `SKILL.md`, add its rules to the "Always" section of the generated `AGENTS.md`, translated. It holds the personal defaults of whoever installed the skill.
- Do not create area folders, empty guides, specs for future areas or tool configuration nobody asked for: they are born with the code.
- If a step is refused (a shell copy of the script, a write under `.claude/`), do it with the file tools instead. If it is still refused, finish everything else, do not leave `AGENTS.md` citing files that were not written, and tell the owner exactly what is missing and the command that completes it.
- Hook the check into the command that validates the repo, if one exists (a script in `package.json`, a `Makefile` target, a CI step). If there is none, it stays a separate command in `AGENTS.md` → "Commands". The check needs Node; if the project's CI will not have it, say so in the report.

## 4. If the repo already has code

Run `node scripts/check-harness.mjs --areas`. Every folder it lists needs a guide and a spec, and the setup is not finished until it has them. For each folder, read its code and write:

- the guide `.claude/rules/<area>.md` from `assets/area-rule.md`: the area's `paths:` glob and only what must be known before editing. Limit: 60 lines.
- the spec `docs/specs/<area>.md` from `assets/spec-area.md`: how it works today, with its files. Almost everything here comes from the code, so almost every line ends with "(inferred)" and the spec stays `draft`. Each invariant ends with "(enforced by `path`)" or "(not enforced)".
- its row in the "Area guides" table of `AGENTS.md`.

A folder that is not a product area (an entry point that only starts the app, loose utilities, generated files) gets no guide: declare it in `AGENTS.md` with `<!-- harness:no-guide path/ -->`.

## 5. Run the check and deliver

`node scripts/check-harness.mjs` must exit 0. If it fails, fix the harness, not the check.

Short report for the owner: which files were created, the full list of what stayed "TBD" (it is their list of open decisions), the check command with its exit code, and what was not done. Do not commit or push unless asked.
