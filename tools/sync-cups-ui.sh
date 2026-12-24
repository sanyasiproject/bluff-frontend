#!/usr/bin/env bash
# Copies the shared cups UI byte-identical from this app (Wide) into the Upright app: src/cups/ (not kit.tsx, each app's own, nor engine/,
# synced from the backend by its tools/sync-cups.sh), src/bring/ (bring a friend), src/coins/ (prices), src/fun/ (paid extras; not kit.ts, each app's own),
# src/handoff/ (opening the other app), src/hub/ (Home's game filter), src/usage/ (admin Usage), src/rank/ (every game is ranked: strip, changes, words), src/learn/ (the ⓘ and each game's played cases; not kit.tsx, each app's own), src/lib/i18n/hi.cups*.ts, hi.fun*.ts, hi.learn*.ts, hi.bring.ts, hi.coins.ts, hi.handoff.ts, hi.hubfilter.ts, hi.usage.ts and hi.rank.ts, src/art/icons.tsx and
# the shared style sheets (cups-open.css, cups-prize.css, cup-landing.css, bring.css, coin-prices.css, handoff.css, hub-filter.css, usage.css, rank-ui.css, learn*.css, fun*.css).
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
    [ -d coins ] && find coins -type f ! -name .DS_Store
    [ -d fun ] && find fun -type f ! -name .DS_Store ! -path fun/kit.ts
    [ -d handoff ] && find handoff -type f ! -name .DS_Store
    [ -d hub ] && find hub -type f ! -name .DS_Store
    [ -d usage ] && find usage -type f ! -name .DS_Store
    [ -d rank ] && find rank -type f ! -name .DS_Store
    [ -d learn ] && find learn -type f ! -name .DS_Store ! -path learn/kit.tsx
    find lib/i18n -maxdepth 1 -type f \( -name 'hi.cups*.ts' -o -name 'hi.fun*.ts' -o -name 'hi.learn*.ts' -o -name hi.bring.ts -o -name hi.coins.ts -o -name hi.handoff.ts -o -name hi.hubfilter.ts -o -name hi.usage.ts -o -name hi.rank.ts \)
    echo art/icons.tsx
    printf 'styles/%s\n' cups-open.css cups-prize.css cup-landing.css bring.css coin-prices.css handoff.css hub-filter.css usage.css rank-ui.css
    find styles -maxdepth 1 -type f \( -name 'fun*.css' -o -name 'learn*.css' \)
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
rsync -a --delete --checksum --exclude=.DS_Store "$here/src/coins/" "$app/src/coins/"
mkdir -p "$app/src/fun"
rsync -a --delete --checksum --exclude=/kit.ts --exclude=.DS_Store "$here/src/fun/" "$app/src/fun/"
rsync -a --delete --checksum --exclude=.DS_Store "$here/src/handoff/" "$app/src/handoff/"
mkdir -p "$app/src/hub"
rsync -a --delete --checksum --exclude=.DS_Store "$here/src/hub/" "$app/src/hub/"
mkdir -p "$app/src/usage"
rsync -a --delete --checksum --exclude=.DS_Store "$here/src/usage/" "$app/src/usage/"
mkdir -p "$app/src/rank"
rsync -a --delete --checksum --exclude=.DS_Store "$here/src/rank/" "$app/src/rank/"
mkdir -p "$app/src/learn"
rsync -a --delete --checksum --exclude=/kit.tsx --exclude=.DS_Store "$here/src/learn/" "$app/src/learn/"
rsync -a --delete --checksum --include='hi.cups*.ts' --include='hi.fun*.ts' --include='hi.learn*.ts' --include=hi.bring.ts --include=hi.coins.ts --include=hi.handoff.ts --include=hi.hubfilter.ts --include=hi.usage.ts --include=hi.rank.ts --exclude='*' "$here/src/lib/i18n/" "$app/src/lib/i18n/"
rsync -a --checksum "$here/src/art/icons.tsx" "$app/src/art/icons.tsx"
rsync -a --checksum "$here/src/styles/"{cups-open,cups-prize,cup-landing,bring,coin-prices,handoff,hub-filter,usage,rank-ui}.css "$app/src/styles/"
rsync -a --delete --checksum --include='fun*.css' --include='learn*.css' --exclude='*' "$here/src/styles/" "$app/src/styles/"
check && echo "synced bluff-frontend-portrait: src/cups (not kit.tsx, engine/), src/bring, src/coins, src/fun (not kit.ts), src/handoff, src/hub, src/usage, src/rank, src/learn (not kit.tsx), hi.cups*.ts, hi.fun*.ts, hi.learn*.ts, hi.bring.ts, hi.coins.ts, hi.handoff.ts, hi.hubfilter.ts, hi.usage.ts, hi.rank.ts, icons.tsx and the shared style sheets"
