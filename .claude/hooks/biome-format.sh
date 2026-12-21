#!/usr/bin/env bash
# PostToolUse hook (Edit|Write): format and safe-fix the file Claude just changed, with the repo's biome.json.
# Silent on success. Lint errors Biome cannot fix go to stderr with exit 2, so Claude sees and fixes them.
# Files biome.json leaves out (Markdown, dist/, node_modules/) and files outside the project are skipped.
set -u

file=$(jq -r '.tool_response.filePath // .tool_input.file_path // empty')
[ -n "$file" ] || exit 0

root=${CLAUDE_PROJECT_DIR:-$(pwd)}
case "$file" in
    "$root"/*) ;;
    *) exit 0 ;;
esac

biome="$root/node_modules/.bin/biome"
[ -x "$biome" ] || exit 0

cd "$root" || exit 0
if ! out=$("$biome" check --write --no-errors-on-unmatched --files-ignore-unknown=true "$file" 2>&1); then
    printf '%s\n' "$out" >&2
    exit 2
fi
