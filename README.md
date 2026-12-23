# moreweb Research

Measurements, experiments and what they taught us. Each subject folder says what is proven, what is not, and how to repeat it.

We publish the work as it happens, including the parts that failed and the questions still open. Some subjects test private products; those are described by behaviour only. Findings, methods, data and tools are public.

## Subjects

| Subject | In short | Date |
|---|---|---|
| [Browser calls on bad networks](calls-on-bad-networks/) | Keeping voice alive through packet loss, slow links and network changes | December 2026 |

## Layout

Each subject is one top-level folder:

| Path | Contents |
|---|---|
| `README.md` | The short version: findings, status, contents and terms |
| `01-...md`, `02-...md`, ... | The method, the measurements and the mistakes |
| `data/` | Raw results and what is in them |
| `tools/` | Scripts and notes to repeat the work |

[_template/](_template/README.md) is the starting point for a new subject. [CONTRIBUTING.md](CONTRIBUTING.md) covers corrections, replications and new work.

## Citing

Cite the subject folder and its date. For the repository as a whole, GitHub reads [CITATION.cff](CITATION.cff).

## License

Text, data and code are under the [MIT License](LICENSE).
