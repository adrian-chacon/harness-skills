# Changelog

## 1.3.0

- `harness` migrates a repo that already has agent instructions: inventory first, every claim checked against the code, operational knowledge kept in full, nothing dropped without the owner seeing it.
- The check fails when a file still mentions an instruction file that was deleted.
- `harness-audit` reports what a migration lost, and reads every spec a guide cites.

## 1.2.2

- `harness` finishes the job on a repo that already has code: it writes the guide and spec of every area itself instead of handing over to another skill.
- `harness-catchup` sends a repo without a harness to `harness` and stops there.
- `harness` says what to do when a write or a copy is refused, instead of leaving the setup half done.
- The eval case for a newly built area ships its starting repo, so `claude plugin eval` can run all three cases.

## 1.2.1

- Installable as a Claude Code plugin: `.claude-plugin/plugin.json` and a single-plugin marketplace in this repo.

## 1.2.0

- Guides and specs point to the code for values instead of copying them.
- Every invariant says how it is checked; the check rejects a `current` spec with an invariant that does not.
- Writing a guide or spec ends with checking it against the code. Only the owner marks a spec `current`.
- An area still being prototyped gets a short guide and a minimal spec.
- The generated `AGENTS.md` asks for an audit before each release to production.

## 1.1.0

- New skill `harness-audit`: a read-only report on how well a repo supports an agent, with or without a harness.
- `check-harness.mjs --audit` prints the measurements as JSON: areas, lines to learn each one, open markers, and commits since each spec was reviewed.
- `harness-check` no longer points a repo without a harness to `harness-catchup`.

## 1.0.0

- Four self-contained skills: `harness`, `harness-area`, `harness-catchup`, `harness-check`.
- `harness-catchup` gains a second pass that checks existing guides and specs against the code.
- The check also rejects a `current` spec that says "to be decided", "undecided", «sin decidir» or «sin definir».
- Personal defaults move out of the `AGENTS.md` template into an optional, untracked `preferences.local.md`.
