# Plan: Era 3, Web 1.0 (1990s), new era (design document only)

## Context
The 1990s are when code moves onto the Web: personal pages, hit counters, scrolling text, CGI forms. This era adds the game's **first secondary meter (Visitors)**, which boosts money. It is unlocked at **10 lifetime Commits**, the old Dark IDE threshold. See [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).

**Scope: only the design document.**

## Decisions
- Unlock at **10** Commits, base RAM **14 MB**, RAM needed **18**, so **2** expansions are needed.
- **Style:** grey background `#c0c0c0`, beveled 3D buttons, serif font, blue underlined links (`#0000ee`, visited `#551a8b`), a `<marquee>` banner scrolling across the top, an "under construction" pixel image, and a hit counter in the footer. With JavaScript, the native language, the script is shown as HTML source (`<script>` blocks inside a page). The rest of the look stays with any language.
- **Exclusive mechanic: Visitors** (`visitors`, a new resource, reset at each Refactor). The hit counter is a second meter that increases money.
- New anomaly: `not_found` (404).
- **Opened by release `v2.0.0`**: 10 Commits, 25 k$; its own card, `v3.0.0` (50 Commits, 3 M$), opens Era 4. Prices follow `25 × seuil³`, see Releases in [ERA_00_OVERVIEW](ERA_00_OVERVIEW.md).
- **Code languages:** **JavaScript** (native, used by "Auto"), Perl. Cosmetic only, see [CODE_LANGUAGES](CODE_LANGUAGES.md).

## New content

**Era**
| id | name | unlock | opened by (release, price) | base RAM | unit | RAM needed (cumulative) | expansions needed |
|---|---|---|---|---|---|---|---|
| `era_3` | **Le Web 1.0** (EN: Web 1.0) | 10 | `v2.0.0`, 25 k$ | 14 | MB | 18 | 2 |

**Currency**
| id | name | era | role |
|---|---|---|---|
| `visitors` | **Visiteurs** | 3 | Produced by `html_page`, boosts gain through `hit_counter`, turned into clicks by `cgi_form`. Reset at Refactor. |

**Instructions (era 3)**
| id | signature | effect per level | base cost | mult | RAM | max |
|---|---|---|---|---|---|---|
| `html_page` | `<html>` | +[lvl] visitors/s | 500 $ | ×1.20 | 1 | ∞ |
| `marquee` | `<marquee>` | Visitor production ×(1 + 0.5 × lvl) | 2 000 $ | ×1.40 | 2 | 25 |
| `hit_counter` | `counter.cgi` | Gain ×(1 + 0.1 × lvl × log10(visitors)) | 5 000 $ | ×1.50 | 2 | 20 |
| `cgi_form` | `cgi-bin/form.pl` | 1 % × lvl of visitors/s become automatic `run()` clicks (they also trigger `gosub`) | 10 000 $ | ×1.60 | 3 | 15 |

Era RAM total: 8.

**Anomaly**
| id | era | console | penalty (if ignored) | reward (if patched) |
|---|---|---|---|---|
| `not_found` | 3+ | `404 Not Found` | A random instruction stops working until it is clicked | **Bookmark:** visitor production ×3 for 20 s |

**Formulas**
- `visiteurs/s = n_html × (1 + 0,5 × n_marquee)` (×3 during Bookmark).
- `hit = 1 + 0,1 × n_hit × log10(max(visiteurs, 1))`, a factor in `G`.
- `clics auto/s = 0,01 × n_cgi × visiteurs/s`.

## Edits to the design document
1. **Part 2 §1:** insert "Ère 3 : Le Web 1.0 (Années 90) — Pages grises, liens bleus, texte défilant et compteur de visites. Les Visiteurs deviennent une deuxième jauge."
2. **Part 2 §2:** add a "Les Visiteurs (La Deuxième Jauge)" brick.
3. **Part 3:** add the "ERA 3: 1990s WEB 1.0" screen (grey page, `<marquee>`, footer counter, beveled buttons).
4. **Part 4 §1:** add the `visitors` row.
5. **Part 4 §2:** add the 4 rows above.
6. **Part 4 §3:** add the `era_3` row. Palette & Style: "Fond `#c0c0c0`, boutons biseautés, police serif, liens bleus soulignés, `<marquee>`." Mécanique exclusive: "Visiteurs et compteur de visites, erreurs 404."
7. **Part 4 §4:** add the `not_found` row.
8. **Part 4 §6:** add the formulas. In the JSON: `playerState.visitors: 0`, `era_3`, the 4 upgrades, and `formulas.visitorsPerSec`, `formulas.hitFactor` and `formulas.autoClicks`.
9. **Part 5:** `html_page` goes with the infinite linear gains (money sink).
10. **Part 4 §3, `era_3` row, "Langages" column (see CODE_LANGUAGES):** "JavaScript (natif), Perl". In the JSON: `"languages": ["javascript", "perl"]`.
11. **Part 4 §3, `era_3` row, "Ouverte par" column:** "`v2.0.0` : 10 Commits, 25 k$". In the JSON: `"releaseCost": 2.5e4`.

## Verification
- RAM: 1 + 2 + 2 + 3 = 8; cumulative 10 + 8 = 18; base 14, so 2 expansions.
- `visitors` is reset at Refactor (Part 2 §3, "Ce qui est réinitialisé").
- The JSON block still parses.
- Release price: `v2.0.0` = 25 k$ here, in the ERA_00 Releases table and in the JSON (`2.5e4`).
