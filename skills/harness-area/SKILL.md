---
name: harness-area
description: "Writes the guide and the spec for an area of code that was just built and has none, and registers it in AGENTS.md. Use when a new folder, module or feature area is built for the first time in a repo that has a harness, when the user says 'document this area', 'add the guide for X', 'write the spec for X', or when the harness check fails with 'has code and no guide covers it'."
license: MIT
compatibility: "Requires Node.js 18+ and git, and a repository already set up with the harness skill (AGENTS.md and scripts/check-harness.mjs)."
metadata:
  version: "1.2.0"
---

# Harness: document a newly built area

In a repo with a harness, the change that builds an area for the first time also creates its guide and its spec. The check enforces it: a folder with code that no guide covers makes it fail.

If the repo has no `AGENTS.md` or no `scripts/check-harness.mjs`, it has no harness yet: set it up with the `harness` skill first.

## The rule that outranks everything else

**Write only what the owner said or what the code shows.** A made-up spec is worse than an empty one: the next agent reads it as truth.

- What nobody decided is written **"TBD"**.
- What you deduce from the code, and the owner did not confirm, ends with **"(inferred)"**. This includes behaviour, invariants, and commands: a test command nobody gave you and you did not see run is an inference.
- Use exactly those two markers, not a synonym ("proposal", "not measured", "pending"): the check only recognises them.
- Do not copy into a guide or spec a value that lives in code (numbers, ranges, limits, lists, versions): name the file or constant that holds it. A copied value is true only until the next edit.
- A spec carrying either marker stays `status: draft`. Only the owner moves it to `current`; propose it when no marker is left.
- An invariant is written only after searching the code for a counterexample. If the code already breaks it, it is not an invariant: report the conflict to the owner and write nothing. Each invariant ends with how it is checked: "(enforced by `path/to/test-or-lint`)" or "(not enforced)". In Spanish: «(lo hace cumplir `ruta`)» or «(sin comprobación automática)». The marker goes on the invariants of the spec; a line can carry it together with "(inferred)".
- Code says what it does, not whether that is what was wanted. Do not turn an inference into a decision on your own.

Write in the repo's language (see `AGENTS.md` → "Language"), markers included (Spanish: «Por decidir», «(inferido)»). File names, front-matter keys and their values (`draft`, `current`) stay in English.

## Steps

1. **Find the area.** Use the one the user named. If none was named, run `node scripts/check-harness.mjs --areas` and take the folders it lists.
2. **Read the area's code**, and what the owner said about it in the conversation.
3. **Guide** `.claude/rules/<area>.md` from `assets/area-rule.md`. It carries the area's `paths:` glob and only what must be known before editing: decisions made, invariants, traps. Two true lines beat fifteen assumed ones. Limit: 60 lines.
4. **Spec** `docs/specs/<area>.md` from `assets/spec-area.md`: how it works today, with its files. If the area uses an external service, record whether its key capability is "confirmed" with a real call or "unconfirmed"; a test that mocks the provider does not confirm it.
5. **Row** in the "Area guides" table of `AGENTS.md`: the path, the guide and the spec.
6. **Base specs:** add the area to `docs/specs/product.md` → "What it does today" and to `docs/specs/architecture.md` → "Repo layout". A decision the owner just made replaces its "TBD" there.
7. **Verify what you wrote.** Re-read the guide and the spec and check against the code every invariant, every command and every value they still state. Writing code and its document in the same sitting is exactly when the two disagree unnoticed. Fix what does not match.
8. **Run** `node scripts/check-harness.mjs`. It must exit 0. If it fails, fix the documents, not the check.

**An area still being prototyped** (the owner says so, or it is being redesigned from one day to the next) gets less, not more: a guide with only what is decided, and a spec with its front matter, one sentence on what the area is for, its invariants and its "TBD" list. Leave "How it works today" as one line saying it will be written when the area settles. Describing a moving target produces false lines.

A folder that is not a product area (the entry point that only starts the app, like `cmd/api/`; loose utilities; generated files) needs no guide: declare it in `AGENTS.md` with `<!-- harness:no-guide path/ -->`.

## Report

Files created and changed, everything left "TBD" or "(inferred)" as a short list for the owner to confirm, any folder declared guide-less and why, and the check command with its exit code. Do not commit or push unless asked.
