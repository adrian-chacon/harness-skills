---
name: harness-catchup
description: "Repairs the harness of a repo that already has code: finds folders with code and no guide or spec, checks existing guides and specs against what the code does today, and drafts what is missing with every inference marked. Use when the user says 'catch up this repo', 'bring the agent docs up to date', 'fix the specs', 'the specs are out of date', or after a stretch of work where the documents were not kept up."
license: MIT
compatibility: "Requires Node.js 18+ and git, and a repository already set up with the harness skill (AGENTS.md and scripts/check-harness.mjs)."
metadata:
  version: "1.3.0"
---

# Harness: catch up a repo that already has code

The check script proves the harness is well-formed. It cannot prove that what is written is true. This skill does both passes: what is missing, and what is no longer true.

If the repo has no `AGENTS.md` or no `scripts/check-harness.mjs`, it has no harness yet and this skill cannot create one. Switch to the `harness` skill and follow it to the end: it sets the harness up and, in a repo that already has code, also writes the guide and spec of every area. There is nothing left for this skill to do afterwards.

## The rule that outranks everything else

**Write only what the owner said or what the code shows.** In this mode almost everything comes from the code, so almost everything is an inference and must say so.

- What nobody decided is written **"TBD"**.
- What you deduce from the code, and the owner did not confirm, ends with **"(inferred)"**. This includes behaviour, invariants, and commands: a command nobody gave you and you did not see run is an inference.
- Use exactly those two markers, not a synonym ("proposal", "not measured", "pending"): the check only recognises them.
- Do not copy into a guide or spec a value that lives in code (numbers, ranges, limits, lists, versions): name the file or constant that holds it. A copied value is true only until the next edit.
- A spec carrying either marker stays `status: draft`. Only the owner moves it to `current`; propose it when no marker is left.
- An invariant is written only after searching the code for a counterexample. If the code already breaks it, it is not an invariant: report the conflict to the owner and write nothing. Each invariant ends with how it is checked: "(enforced by `path/to/test-or-lint`)" or "(not enforced)". In Spanish: «(lo hace cumplir `ruta`)» or «(sin comprobación automática)». The marker goes on the invariants of the spec; a line can carry it together with "(inferred)".
- Code says what it does, not whether that is what was wanted. Do not turn an inference into a decision on your own, even when the code looks clear.

Write in the repo's language (see `AGENTS.md` → "Language"), markers included (Spanish: «Por decidir», «(inferido)»). File names, front-matter keys and their values (`draft`, `current`) stay in English.

## Pass 1: what is missing

1. Run `node scripts/check-harness.mjs --areas`. It lists the folders with code that no guide covers.
2. For each one, read the code and write, without waiting for an answer (the owner corrects on the file):
   - the guide `.claude/rules/<area>.md` from `assets/area-rule.md`: the area's `paths:` glob and only what must be known before editing. Limit: 60 lines.
   - the spec `docs/specs/<area>.md` from `assets/spec-area.md`: how it works today, with its files; external services as "confirmed" with a real call or "unconfirmed".
   - its row in the "Area guides" table of `AGENTS.md`.
3. A folder that is not a product area (an entry point that only starts the app, loose utilities, generated files) gets no guide: declare it in `AGENTS.md` with `<!-- harness:no-guide path/ -->`.

## Pass 2: what is no longer true

For every existing guide and spec, check its concrete claims against the code: file paths, names, behaviours, numbers. Then:

- **Invariants:** check each one by searching the code for a counterexample. If the code breaks a written rule, leave the written line exactly as it is and do not touch the code: either the rule or the code is wrong, and that is the owner's call. Report it as a conflict.
- **False or stale:** rewrite the line to what the code does today, ending with "(inferred)", and move the spec back to `status: draft`. If the line stated a value that lives in code, replace the value with a pointer to the file or constant instead of writing the new value.
- **Copied values that are still true:** replace them with a pointer too; they are the next lines to go false.
- **Invariants with no check marker:** add "(enforced by `path`)" if a test or lint rule covers it, otherwise "(not enforced)".
- **"TBD" that the code already settled:** replace it with what the code does, ending with "(inferred)".
- **Commands in `AGENTS.md`:** confirm each exists where it says (manifest, Makefile, scripts). Fix or remove the ones that do not.
- **Guide globs:** a `paths:` glob that no longer matches the area's files is corrected.
- **`AGENTS.md` near its 120-line limit:** move what belongs to one area down to its guide.

## Deliver

1. Re-read every document you wrote or changed and check against the code each invariant, command and value it still states.
2. Run `node scripts/check-harness.mjs`. It must exit 0. If it fails, fix the documents, not the check.
3. Report: guides and specs created; lines corrected, each as "was → is"; conflicts between a written rule and the code; folders declared guide-less and why; the check command with its exit code.
4. Hand the owner the inferred items as yes/no questions, five at most per batch, highest consequence first. What they confirm loses its marker.

Do not commit or push unless asked.
