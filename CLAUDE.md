@AGENTS.md

## Claude Code

- **Read [GAME.md](GAME.md) before rule work and [DESIGN.md](DESIGN.md) before UI work.** They are not imported
  here, to keep the context small.
- **Project skills** in `.claude/skills/`: `/balance` (tune pacing with the simulator), `/add-text` (player text in
  both catalogs), `/ui-change` (components and styles across the three designs).
- **A PostToolUse hook** (`.claude/hooks/biome-format.sh`) runs `biome check --write` on every file you edit or write.
  Don't run `npm run format` after each edit. If Biome reports an error it cannot fix, the hook says so: fix it.
- **`.claude/settings.json`** pre-allows the test, check, lint, build, simulator and read-only git commands. Personal
  overrides go in `.claude/settings.local.json`, which git ignores.
