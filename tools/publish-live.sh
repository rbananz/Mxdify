#!/usr/bin/env bash
# Sends the update in dist/live/ to everyone: pushes it to the "live" branch of your GitHub repo.
# Installed copies of Mxdify read  https://raw.githubusercontent.com/<you>/<repo>/live/manifest.json
#
#   1. bump  const BUILT_VERSION = '…'  in runtime/mxdify.js
#   2. ./build.sh            (signs dist/live/ with keys/live-signing-key.pem)
#   3. tools/publish-live.sh
#
# Roll back: build the older version (with a version number HIGHER than the bad one, e.g. 2.7.3 → 2.7.4)
# and publish that. Updates that fail to start twice are rolled back on each computer automatically.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f dist/live/manifest.json ] || { echo "No signed update in dist/live — run ./build.sh first (needs the live-update key)."; exit 1; }
V=$(python3 -c "import json;print(json.load(open('dist/live/manifest.json'))['v'])")
REMOTE=$(git remote get-url origin)
T=$(mktemp -d)
if ! git clone --quiet --depth 1 --branch live "$REMOTE" "$T" 2>/dev/null; then
  git init -q "$T"; git -C "$T" checkout -q -b live; git -C "$T" remote add origin "$REMOTE"
fi
# Actions checkouts carry a token in the extra header; reuse it for the push
if H=$(git config --get "http.https://github.com/.extraheader" 2>/dev/null); then git -C "$T" config http.https://github.com/.extraheader "$H"; fi
git -C "$T" config user.name  "${GIT_AUTHOR_NAME:-Mxdify release bot}"
git -C "$T" config user.email "${GIT_AUTHOR_EMAIL:-mxdify-bot@users.noreply.github.com}"
cp dist/live/mxdify.js dist/live/manifest.json "$T/"
printf '# Mxdify live updates\n\nThis branch is read by installed copies of Mxdify. Published by tools/publish-live.sh — do not edit by hand.\n' > "$T/README.md"
git -C "$T" add -A
git -C "$T" commit -qm "Live update $V" || { echo "Nothing new to publish ($V is already live)."; exit 0; }
git -C "$T" push -q origin live
rm -rf "$T"
echo "✔ Mxdify $V is live — installed copies pick it up within a few hours."
