# Contributing

Corrections, failed replications and new subjects are welcome. Open an issue or a pull request.

## Reporting a problem or a correction

Name the subject, the file and the claim. Include what you observed, how you tested it, and your environment (operating system, browser, hardware, build). If a number looks wrong, include the conditions and any raw data or logs.

Numbers in this repository should trace back to files in the subject's `data/` folder. If they do not, that is a bug worth reporting.

## Repeating a test

Note the date, build and environment, and say where your conditions differ from the original. Negative results are useful. A test that did not reproduce is a finding, not a failed contribution.

## Adding a subject

1. Create a folder named after the subject in plain lowercase words joined by hyphens, for example `calls-on-bad-networks/`.
2. Start its `README.md` from [_template/README.md](_template/README.md). Put the short version there: findings, status and contents.
3. Put the long form in numbered notes (`01-method.md`, `02-...md`). State what is observed, what is inferred and what is not proven.
4. Put raw results in `data/` and explain every file in `data/README.md`.
5. Put scripts in `tools/` with a `tools/README.md` that says what each one does, what it needs and whether it runs on its own.
6. Add a row to the Subjects table in the root [README.md](README.md).

## Rules for claims and data

- Separate what was measured from what was suspected or left untested.
- Record the number of runs, the conditions and any runs thrown away, and why.
- Leave in the results that disagree with the conclusion.
- Do not claim to be better than a named product unless it was tested under the same conditions.
- No personal data, customer details, credentials, internal hostnames or private endpoints. Describe private products by behaviour unless their owner has cleared a name.
- Define terms that a reader outside the project would not know.

## Checks

Before opening a pull request, run `node .github/scripts/check.mjs` from the repository root. It checks relative Markdown links and parses every JSON, JSONL and CSV data file, and checks JavaScript syntax. CI runs the same step plus Python and shell syntax checks.

## Style

Short sentences, plain words and exact numbers. Write in the house voice ("we"), but do not claim a team that does not exist. Do not reformat existing data files in an unrelated change.

Contributions are accepted under the repository's [MIT License](LICENSE).
