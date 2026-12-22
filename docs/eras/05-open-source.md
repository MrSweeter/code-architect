# Era 5: Open Source (early 2010s)

Code becomes shared: public packages, stars, pull requests, continuous integration. The era fits the game's own theme
(Commits, Git). It brings dependencies, which pay well but make the script fragile, and the first cost reduction.

## At a glance

- **Opened by:** `v4.0.0`, at 250 lifetime Commits.
- **Release:** `v5.0.0` opens Era 6.
- **RAM:** 38 GB.
- **Languages:** Python (native), Ruby.
- **Currency:** `stars` (★), reset at each Refactoring.
- **Anomaly:** `dep_break`.
- **Critical:** `supply_chain`.

## Look

The game's first light theme: a white page (`#ffffff`), dark text (`#24292f`), a green accent, ★ stars and a
contribution heatmap strip under the star counter. Generic: no real platform's logo or name.

## Mechanic

**Dependencies and stars.** `import` multiplies the gain but makes bugs more frequent and can break. Published packages
earn stars, and stars pay for merges: the produce-then-spend pattern that Qubits repeat in Era 8.

## Instructions

| id | Signature | What it does |
| :--- | :--- | :--- |
| `import_lib` | `import [pkg]` | Multiplies the gain per level, but bugs come more often. |
| `publish_pkg` | `publish()` | +1 star a second per level. |
| `pull_request` | `merge(PR #[niv])` | Multiplies the gain per level. Paid in stars. |
| `ci_pipeline` | `pipeline.yml` | Every instruction costs less per level, up to a cap so nothing becomes free. |

## Anomaly

`dep_break`: `ERR! Dependency not found`, only once `import_lib` is installed. The imports lose their bonus until it is
patched. Patching it gives an **Emergency fork**: a handful of stars.

## Story

Strangers star and patch the script, and prev merges a PR written in their exact style by nobody. See
[lore.md](../lore.md#5-open-source).
