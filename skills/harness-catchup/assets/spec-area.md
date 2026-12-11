---
area: {{area}}
status: draft
reviewed: {{TODAY, YYYY-MM-DD}}
paths: ["{{AREA GLOB}}"]
---
# {{Area}}

{{One or two sentences: what the area solves.}}

## How it works today

{{What the code does today, with its files. Values that live in code (numbers, limits, lists) are not copied: name the file or constant. Anything read off the code that the owner did not confirm ends with "(inferred)". Area still being prototyped: one line saying this section is written when the area settles.}}

## Invariants

{{What must always hold, one per line, each ending with "(enforced by `path/to/test-or-lint`)" or "(not enforced)". Write one only after searching the code for a counterexample. Those that already cost a failure also go in the area guide. None known: "None identified yet."}}

## External services

{{The ones the area uses and whether their key capability is "confirmed" with a real call or "unconfirmed". If it uses none, delete the section.}}

## How it is tested

{{Command and what it covers. No tests: "No tests yet."}}

## TBD

{{One line per open question. When nothing is undecided or inferred, delete the section and propose `status: current` to the owner.}}
