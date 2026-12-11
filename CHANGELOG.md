# Changelog

## 1.1.0

- New skill `harness-audit`: a read-only report on how well a repo supports an agent, with or without a harness.
- `check-harness.mjs --audit` prints the measurements as JSON: areas, lines to learn each one, open markers, and commits since each spec was reviewed.
- `harness-check` no longer points a repo without a harness to `harness-catchup`.

## 1.0.0

- Four self-contained skills: `harness`, `harness-area`, `harness-catchup`, `harness-check`.
- `harness-catchup` gains a second pass that checks existing guides and specs against the code.
- The check also rejects a `current` spec that says "to be decided", "undecided", «sin decidir» or «sin definir».
- Personal defaults move out of the `AGENTS.md` template into an optional, untracked `preferences.local.md`.
