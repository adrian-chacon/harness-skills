---
area: {{area}}
status: draft
reviewed: {{TODAY, YYYY-MM-DD}}
paths: ["{{AREA GLOB}}"]
---
# {{Area}}

{{One or two sentences: what the area solves.}}

## How it works today

{{What the code does today, with its files. Anything read off the code that the owner did not confirm ends with "(inferred)".}}

## Invariants

{{What must always hold. Those that already cost a failure also go in the area guide. None known: "None identified yet."}}

## External services

{{The ones the area uses and whether their key capability is "confirmed" with a real call or "unconfirmed". If it uses none, delete the section.}}

## How it is tested

{{Command and what it covers. No tests: "No tests yet."}}

## TBD

{{One line per open question. When nothing is undecided or inferred, delete the section and move to `status: current`.}}
