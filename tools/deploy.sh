#!/usr/bin/env bash
# Build the Hexo site and deploy the generated public/ output to the main branch
# (GitHub Pages legacy source). Requires GH_TOKEN in the environment or as $1.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TOKEN="${GH_TOKEN:-${1:-}}"
REPO="https://github.com/SENSEiXENUS/senseixenus.github.io.git"
DEPLOY_DIR="${DEPLOY_DIR:-/root/hexo-deploy}"

if [ -z "$TOKEN" ]; then
  echo "Usage: GH_TOKEN=... $0" >&2
  exit 1
fi

cd "$ROOT"
echo "==> Building"
npx hexo clean
npx hexo generate

if [ ! -d "$DEPLOY_DIR/.git" ]; then
  git clone -q "https://x-access-token:${TOKEN}@github.com/SENSEiXENUS/senseixenus.github.io.git" "$DEPLOY_DIR"
fi
cd "$DEPLOY_DIR"
GIT_TERMINAL_PROMPT=0 git fetch -q "https://x-access-token:${TOKEN}@github.com/SENSEiXENUS/senseixenus.github.io.git" main
git checkout -q -B main FETCH_HEAD
git reset -q --hard
git clean -fdq
find . -maxdepth 1 -mindepth 1 ! -name .git -exec rm -rf {} +
cp -a "$ROOT/public/." .
touch .nojekyll
git add -A
if git diff --cached --quiet; then
  echo "No changes to deploy."
  exit 0
fi
git commit -q -m "Deploy site $(date -u +%Y-%m-%dT%H:%M:%SZ)"
GIT_TERMINAL_PROMPT=0 git push "https://x-access-token:${TOKEN}@github.com/SENSEiXENUS/senseixenus.github.io.git" main

cd "$ROOT"
GIT_TERMINAL_PROMPT=0 git push "https://x-access-token:${TOKEN}@github.com/SENSEiXENUS/senseixenus.github.io.git" HEAD:refs/heads/hexo

echo "==> Deployed. Live: https://senseixenus.github.io/"
