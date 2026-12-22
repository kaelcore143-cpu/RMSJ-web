#!/usr/bin/env bash
# Compila la web y publica dist/ en la rama gh-pages, sin cambiar de rama.
# Uso: npm run deploy            (compila, confirma y sube)
#      npm run deploy -- --local (compila y confirma, sin subir)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
npm run build
touch dist/.nojekyll

GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/deploy-index"
export GIT_INDEX_FILE
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
rm -f "$GIT_INDEX_FILE"
git --work-tree=dist add -A -f .
tree=$(git write-tree)

git show-ref --verify --quiet refs/heads/gh-pages || git fetch -q origin gh-pages:gh-pages 2>/dev/null || true
parent=$(git rev-parse -q --verify refs/heads/gh-pages || true)
message="${DEPLOY_MESSAGE:-Publica $(git rev-parse --short HEAD)}"
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "$message")
git update-ref refs/heads/gh-pages "$commit"
[ "${1:-}" = "--local" ] || git push origin gh-pages
