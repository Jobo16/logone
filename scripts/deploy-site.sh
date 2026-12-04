#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
npm run test:site
KEY="${LOGONE_DEPLOY_KEY_FILE:-$ROOT/deploy/logone_deploy_ed25519}"
RSYNC_RSH="ssh -i \"$KEY\" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes"
DEST="logone-deploy@119.28.238.248:/srv/sites/logone/"
rsync -az --delete --chmod=D755,F644 \
  --exclude='CNAME' \
  --exclude='.nojekyll' \
  --exclude='assets/memocat.svg' \
  --filter 'P releases/' \
  --filter 'P releases/*.dmg' \
  --filter 'P releases/*.zip' \
  --filter 'P releases/SHA256SUMS.txt' \
  -e "$RSYNC_RSH" \
  docs/site/ "$DEST"
echo "Deployed docs/site/ -> $DEST"
curl --fail --silent --show-error https://logone.win/ | head -c 200
echo