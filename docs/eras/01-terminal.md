# Era 1: Terminal (1970s)

The start of the game, and its tutorial. The script is one line, `let x = 1;`, and a `run()` to click. The era teaches
the basic loop: click `run()`, buy `let x`, then `while (true)` and `sleep()` so the script runs on its own.
`printf(x)`, `#define K` and `fork()` give a first taste of choosing between instructions. The New Game+ brings the
player back here, so the story ends where it started.

## At a glance

- **Opened by:** the start of the game.
- **Release:** `v1.0.0` opens Era 2.
- **RAM:** 8 KB, room for every instruction of the era.
- **Languages:** C (native), Fortran.
- **Anomaly:** none. Bugs start in Era 2.
- **Critical:** `segfault`, though criticals only strike from Era 2.

## Look

A phosphor terminal: green text on near-black (`#0a140a`, `#33ff33`), in a terminal font, with a glow. In the Classic
and Desk designs it is a text-mode screen: areas framed in double lines with their title in the border, dotted leaders up
to the prices, a RAM gauge written `[##......]`, a block cursor in the console. No button chrome (buttons read `> label`,
in inverse video on hover), no syntax colours, no line numbers. `run()` is always in inverse video.

## Mechanic

The script's core. `let x` and `while (true)` stay pinned above every era in the shop, with their own keys (X, L). Keys
1-4 buy `sleep()`, `printf(x)`, `#define K` and `fork()`. The last three are flat bonuses, outside every multiplier:
they carry Era 1 and fade after it.

## Instructions

| id | Signature | What it does |
| :--- | :--- | :--- |
| `manual_run` | `run()` | Installed from the start. Each click runs one cycle of the script. |
| `var_x` | `let x = [niv]` | +1 base gain per cycle per level, with a milestone bonus every few levels. |
| `while_loop` | `while (true)` | Runs the script on its own, one cycle a second. |
| `sleep_time` | `sleep([ms])` | Shortens the delay between cycles. Needs the loop. |
| `printf_x` | `printf(x)` | Each click on `run()` also earns a share of `x` per level. |
| `define_k` | `#define K [niv]` | A flat base gain per level, added outside the milestone bonus of `x`. |
| `fork_proc` | `fork()` | A second process: a few more cycles a second, with or without the loop, outside every speed bonus. |

## Story

The script prints its first word, and prev's initial commit is already in the git log. See
[lore.md](../lore.md#1-the-terminal).
