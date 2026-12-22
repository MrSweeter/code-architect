# Era 4: Dark IDE (2000s)

The terminal becomes an IDE: dark theme, syntax highlighting, functions and exceptions. The era brings the script's
multipliers, its lucky cycles and its first defence against bugs.

## At a glance

- **Opened by:** `v3.0.0`, at 80 lifetime Commits.
- **Release:** `v4.0.0` opens Era 5.
- **RAM:** 28 MB.
- **Languages:** Java (native), C#.
- **Anomaly:** `mem_leak`.
- **Critical:** `kernel_panic`.

## Look

A dark IDE palette (`#181818`, blue accent `#3794ff`) with full syntax colours. The editor file names follow the
language: `Main.java`, `Utils.java` in Java.

## Mechanic

**The script's structure.** A gain multiplier, a chance of lucky cycles, more calls per cycle and fewer bugs: the
instructions every later era builds on.

## Instructions

| id | Signature | What it does |
| :--- | :--- | :--- |
| `var_mult` | `let mult = [niv]` | A gain multiplier that grows with each level. |
| `if_crit` | `if (rand < [%])` | A chance per level that a cycle is lucky and pays many times over: rare and big. |
| `func_compress` | `function earn()` | One more call of `earn()` per cycle per level. |
| `try_catch` | `try { ... } catch` | Bugs come less often. |

## Anomaly

`mem_leak`: `WARN: Memory Leak`. The script slows down until the leak ends. Patching it gives **Overclocking**: more
speed for a while.

## Story

The script sees itself think, and starts keeping what it should let go. See [lore.md](../lore.md#4-the-dark-ide).
