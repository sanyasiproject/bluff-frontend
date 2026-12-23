#!/usr/bin/env bash
# Copies the shared cups UI byte-identical from this app (Wide) into the Upright app: src/cups/ (not kit.tsx, each app's own, nor engine/,
# synced from the backend by its tools/sync-cups.sh), src/bring/ (bring a friend), src/lib/i18n/hi.cups*.ts and hi.bring.ts, src/art/icons.tsx
# and the shared style sheets (cups-open.css, cups-prize.css, cup-landing.css, bring.css).
# --check only compares and exits 1 on a difference.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
app="$here/../bluff-frontend-portrait"
[ -d "$app/src" ] || { echo "no $app/src"; exit 1; }

# the shared files of one app, relative to its src/
shared() {
  (
    cd "$1/src"
    [ -d cups ] && find cups -type f ! -name .DS_Store ! -path cups/kit.tsx ! -path 'cups/engine/*'
    [ -d bring ] && find bring -type f ! -name .DS_Store
    find lib/i18n -maxdepth 1 -type f \( -name 'hi.cups*.ts' -o -name hi.bring.ts \)
    echo art/icons.tsx
    printf 'styles/%s\n' cups-open.css cups-prize.css cup-landing.css bring.css
  ) | LC_ALL=C sort
}

check() {
  local bad=0 f
  while IFS= read -r f; do
    if [ ! -f "$here/src/$f" ]; then
      echo "only in Upright: src/$f"
      bad=1
    elif [ ! -f "$app/src/$f" ]; then
      echo "missing in Upright: src/$f"
      bad=1
    elif ! cmp -s "$here/src/$f" "$app/src/$f"; then
      echo "differs: src/$f"
      bad=1
    fi
  done < <({ shared "$here"; shared "$app"; } | LC_ALL=C sort -u)
  return "$bad"
}

if [ "${1:-}" = "--check" ]; then
  check || { echo "cups UI differs between the apps: run tools/sync-cups-ui.sh"; exit 1; }
  echo "cups UI is the same in both apps"
  exit 0
fi

# --delete stays inside each copied set: kit.tsx, engine/ and the other i18n files are never touched
mkdir -p "$app/src/cups"
rsync -a --delete --checksum --exclude=/kit.tsx --exclude=/engine/ --exclude=.DS_Store "$here/src/cups/" "$app/src/cups/"
rsync -a --delete --checksum --exclude=.DS_Store "$here/src/bring/" "$app/src/bring/"
rsync -a --delete --checksum --include='hi.cups*.ts' --include=hi.bring.ts --exclude='*' "$here/src/lib/i18n/" "$app/src/lib/i18n/"
rsync -a --checksum "$here/src/art/icons.tsx" "$app/src/art/icons.tsx"
rsync -a --checksum "$here/src/styles/"{cups-open,cups-prize,cup-landing,bring}.css "$app/src/styles/"
check && echo "synced bluff-frontend-portrait: src/cups (not kit.tsx, engine/), src/bring, hi.cups*.ts, hi.bring.ts, icons.tsx and the shared style sheets"
