# harness-skills

Five agent skills that set up a repository so any coding agent can work in it, and keep that setup honest as the code grows.

By [Adrián Chacón](https://adrianchacon.com). MIT licensed.

A *harness* is what an agent reads before touching a repo: one file of rules, a short guide per area of code, a spec per area that says how it works today, and a check script that fails when those drift apart.

The idea behind all of them: **a harness is filled only from what the owner said and what is already built.** What nobody decided is written "TBD". What was read off the code is marked "(inferred)" until the owner confirms it. Nothing is made up.

## The skills

| Skill | Use it when | What it does |
|---|---|---|
| `harness` | Starting a new or empty repo | Asks seven questions and creates `AGENTS.md`, `CLAUDE.md`, two base specs, a pending folder and `scripts/check-harness.mjs` |
| `harness-area` | An area of code was just built | Writes its guide (`.claude/rules/<area>.md`) and spec (`docs/specs/<area>.md`) and registers it in `AGENTS.md` |
| `harness-catchup` | A repo already has code, or the docs fell behind | Drafts what is missing and checks existing guides and specs against the code |
| `harness-audit` | You want to know how blind an agent is in a repo, with or without a harness | Reports areas without a guide, how much code an agent must read to learn them, written claims that no longer match the code, and rules that live only in comments. Changes nothing |
| `harness-check` | Before delivering, or when the check fails | Runs the check and explains each problem, changing nothing |

## How it stays true

Documents written by the same agent that writes the code go wrong in a predictable way: they are false from the moment they are written, not months later. So the skills follow four rules.

- A guide or spec never copies a value that lives in code. It names the file or constant.
- An invariant is written only after searching the code for a counterexample, and it says how it is checked: by a test or lint rule, or not at all.
- Whoever writes a document checks it against the code before delivering, and only the owner marks a spec `current`.
- An area still being prototyped gets a short guide and almost no spec, until it settles.
- A repo that already has agent instructions is migrated with an inventory: each old item gets a destination or an explicit reason for being dropped, and the owner sees the list before anything is deleted.

A harness pays off most on code that has taken shape. On a new repo where the design changes daily, keep it small.

## What ends up in your repo

```
AGENTS.md                    single source of rules (120 lines at most)
CLAUDE.md                    one line that imports AGENTS.md, plus tool-specific notes
.claude/rules/<area>.md      per-area guide: what to know before editing
docs/specs/product.md        what the product is and is not
docs/specs/architecture.md   stack, layout, environments, external services
docs/specs/<area>.md         how each area works today
docs/pending/                one file per pending item
scripts/check-harness.mjs    the check
```

`node scripts/check-harness.mjs` exits 1 when, among other things, a folder with code has no guide, a document cites a path that does not exist, a rule is written in two places, or a spec is marked `current` while still carrying "TBD" or "(inferred)". It checks that the harness is well-formed, not that what is written is true; `harness-audit` measures that and `harness-catchup` repairs it.

## Requirements

- Node.js 18 or later and git, in the repository where the harness lives. The check has no other dependencies.
- Guides in `.claude/rules/` load by path in Claude Code. Other agents read them from the table in `AGENTS.md`.

## Install

**Claude Code, as a plugin:**

```
/plugin marketplace add adrian-chacon/harness-skills
```

```
/plugin install harness@harness-skills
```

On Claude Code 2.1.275 or later, one step does both: `/plugin install harness --marketplace adrian-chacon/harness-skills`. The skills appear as `harness:harness`, `harness:harness-area`, `harness:harness-catchup`, `harness:harness-audit` and `harness:harness-check`.

**Any agent, with the [skills CLI](https://github.com/vercel-labs/skills):**

```bash
npx skills add adrian-chacon/harness-skills
```

**By hand, for Claude Code:**

```bash
git clone https://github.com/adrian-chacon/harness-skills
```

```bash
cp -R harness-skills/skills/* ~/.claude/skills/
```

## Personal defaults

To add your own rules to every `AGENTS.md` the `harness` skill generates, put them in a file named `preferences.local.md` next to the installed `harness/SKILL.md`, one bullet per rule. The file is ignored by git, so it never gets published.

## Development

```bash
node scripts/validate.mjs
```

It checks the portable `SKILL.md` format, that every cited asset exists, and that templates and scripts shared by two skills are identical. Test cases live in `evals/`. To run them with and without the plugin (real, billed model runs):

```bash
claude plugin eval . --scaffold --allow-tools Write Edit Bash
```

## Author

Created by [Adrián Chacón](https://adrianchacon.com).

## License

MIT. See `LICENSE`.
