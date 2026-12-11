# {{NAME}}: rules for agents

Single source of rules for any agent working in this repo. `CLAUDE.md` imports this file and repeats nothing. Only what applies to every task lives here; what belongs to one area is in its guide (table at the end). Guarded by `node scripts/check-harness.mjs`.

## What {{NAME}} is

- {{WHAT IT IS: one or two sentences, in the owner's words}}
- **It is not:** {{WHAT IT IS NOT, or "TBD"}}
- Detail: `docs/specs/product.md` and `docs/specs/architecture.md`.

## Always

{{ONLY IF THE OWNER ASKED FOR A CANARY:}}
- **Canary:** every reply to the owner, progress updates included, starts with the word "{{WORD}}" and then continues normally. A reply that does not start that way means the agent lost its instructions: compact or open a new session.
- **Language:** {{LANGUAGE}} for all repo content (UI, comments, docs) and for replies.
- **Nothing is made up.** What nobody decided is written "TBD", and what was read off the code is marked "(inferred)" until the owner confirms it. Neither a spec nor a guide is filled in with assumptions.
- **Paths relative to the repo root**, never absolute.
- **The smallest change that solves the whole request.** If you see a bigger improvement, mention it separately.
- **If the request is ambiguous** and a wrong reading would waste work, ask one short question before changing anything.

## Commands

- **Validate the repo:** {{`COMMAND`, or "TBD: nothing to validate yet"}}. It must pass before delivering any change.
- **Validate the harness:** `node scripts/check-harness.mjs`.
- **"It passes" means** one full run of the command on the last commit; the delivery quotes the command and its exit code. Several partial runs do not count, and a failing step must fail the whole command.
- **Environment friction:** {{what is already known: runtime version, ports, operating system; if nothing, "None recorded."}}

## Environments

- {{one line per environment: name → where it runs, which branch feeds it, how it is published; or "TBD"}}

## Git and delivery

- {{WHO APPROVES WHAT: push, PR, merge and deploy, in the owner's words; or "TBD: until then, none of that without an explicit request from the owner"}}
- Nothing destructive (`reset --hard`, `push --force`, `clean`, deleting branches) without explicit confirmation.
- One commit per change, with a clear message.

## Secrets

- Never in the repo or in replies. Do not read or print `.env*` files or credential folders unless the task requires it.

## How to work

- **Before designing** a change that alters how an area works, read its spec, not just its guide.
- **Subagents** receive neither the conversation nor the guides loaded by path. The brief carries the goal, the files, what was already ruled out and, pasted in, the text of the area guide.
- **External services:** before designing on top of a provider capability, confirm it with one minimal real call. A test that mocks the provider does not prove the provider does it. If it could not be confirmed, the delivery says so as an "unverified assumption".
- **Review:** on the final change, after the corrections, with effort that matches the risk. A finding counts when it comes with a failing test or a reproduction.
- **Failures come in families:** on a failure, look for the neighbouring cases of the same defect and close them in the same round.
- **Tests and QA** only delete what they created themselves.

## How this harness grows

- **New area:** the change that builds an area for the first time also creates its guide in `.claude/rules/`, its spec in `docs/specs/` and its row in the table below.
- **Spec:** says how the area works today, and points to the code for values (numbers, limits, lists) instead of copying them. The change that alters behaviour updates the spec. No history: no dates, no "it used to".
- **Writing a guide or spec:** before delivering, check against the code every invariant, command and value the document states. Only the owner marks a spec `current`.
- **Decision made:** it replaces its "TBD" in the same change. A spec moves to `status: current` when nothing in it is undecided or inferred.
- **Invariant:** it ends with how it is checked, "(enforced by `path`)" or "(not enforced)". One that cost a failure becomes a test or a lint rule, and moves up to the area guide in one line.
- **Environment friction that cost a round:** it is recorded under "Commands".
- **Before each release to production:** run `node scripts/check-harness.mjs --audit` (or the harness-audit skill) and look at the red areas.
- A rule lives in one place: here if it applies to every task, in the guide if it belongs to one area.

## Area guides

If you touch an area, read its guide **before editing**; if you change its behaviour, read its spec too.

| If you touch | Read the guide | Detail |
|---|---|---|
{{one row per area that ALREADY HAS code: | description (`path/`) | `.claude/rules/<area>.md` | `docs/specs/<area>.md` |. With no areas yet, leave the table with only its header.}}

## Documentation

- `docs/specs/<area>.md`: how each area works today.
- `docs/pending/`: what is left to do, one file per item.
