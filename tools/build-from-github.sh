#!/usr/bin/env bash
# Clone (or refresh) the Hexo source from GitHub, build the site, and deploy
# the generated output to the `main` branch (GitHub Pages legacy source).
#
# Usage:
#   GH_TOKEN=github_pat_xxx bash tools/build-from-github.sh
#   bash tools/build-from-github.sh github_pat_xxx
#
# Optional env:
#   REPO_URL   override repo URL (default https://github.com/SENSEiXENUS/senseixenus.github.io.git)
#   SRC_BRANCH source branch (default hexo)
#   DST_BRANCH deploy branch (default main)
#   WORKDIR    working directory (default /tmp/senseixenus-deploy)
#   SKIP_BUILD=1  only deploy existing WORKDIR/public
set -euo pipefail

TOKEN="${GH_TOKEN:-${1:-}}"
if [ -z "$TOKEN" ]; then
  echo "Usage: GH_TOKEN=github_pat_xxx bash tools/build-from-github.sh" >&2
  exit 1
fi

REPO_URL="${REPO_URL:-https://github.com/SENSEiXENUS/senseixenus.github.io.git}"
SRC_BRANCH="${SRC_BRANCH:-hexo}"
DST_BRANCH="${DST_BRANCH:-main}"
WORKDIR="${WORKDIR:-/tmp/senseixenus-deploy}"
AUTH_URL="https://x-access-token:${TOKEN}@github.com/SENSEiXENUS/senseixenus.github.io.git"

if [[ "$REPO_URL" != "https://github.com/SENSEiXENUS/senseixenus.github.io.git" ]]; then
  AUTH_URL="$REPO_URL"
  if [[ "$AUTH_URL" == https://* ]]; then
    AUTH_URL="https://x-access-token:${TOKEN}@${AUTH_URL#https://}"
  fi
fi

echo "==> Workdir: $WORKDIR"
mkdir -p "$WORKDIR"

# --- 1. Clone / update source ------------------------------------------------
if [ ! -d "$WORKDIR/source/.git" ]; then
  echo "==> Cloning $SRC_BRANCH branch (shallow)"
  rm -rf "$WORKDIR/source"
  GIT_TERMINAL_PROMPT=0 git clone -q --depth 1 -b "$SRC_BRANCH" --single-branch "$AUTH_URL" "$WORKDIR/source"
else
  echo "==> Updating $SRC_BRANCH branch (shallow)"
  cd "$WORKDIR/source"
  git remote set-url origin "$REPO_URL"
  GIT_TERMINAL_PROMPT=0 git fetch -q --depth 1 "$AUTH_URL" "$SRC_BRANCH"
  git checkout -q -B "$SRC_BRANCH" FETCH_HEAD
  git reset -q --hard
  git clean -fdq
fi
cd "$WORKDIR/source"
git remote set-url origin "$REPO_URL"

node -v
npm -v

# --- 2. Install + build ------------------------------------------------------
if [ "${SKIP_BUILD:-0}" != "1" ]; then
  echo "==> Installing dependencies"
  if [ -f package-lock.json ]; then
    npm ci --no-audit --no-fund
  else
    npm install --no-audit --no-fund
  fi

  echo "==> Building (hexo clean && hexo generate)"
  if [ -x ./node_modules/.bin/hexo ]; then
    ./node_modules/.bin/hexo clean
    ./node_modules/.bin/hexo generate
  else
    npx hexo clean
    npx hexo generate
  fi
fi

if [ ! -f public/index.html ]; then
  echo "Build failed: public/index.html not found" >&2
  exit 1
fi

# --- 3. Deploy generated output to main -------------------------------------
if [ ! -d "$WORKDIR/deploy/.git" ]; then
  echo "==> Cloning $DST_BRANCH branch for deploy (shallow)"
  rm -rf "$WORKDIR/deploy"
  GIT_TERMINAL_PROMPT=0 git clone -q --depth 1 -b "$DST_BRANCH" --single-branch "$AUTH_URL" "$WORKDIR/deploy"
else
  echo "==> Updating $DST_BRANCH branch (shallow)"
  cd "$WORKDIR/deploy"
  git remote set-url origin "$REPO_URL"
  GIT_TERMINAL_PROMPT=0 git fetch -q --depth 1 "$AUTH_URL" "$DST_BRANCH"
  git checkout -q -B "$DST_BRANCH" FETCH_HEAD
  git reset -q --hard
  git clean -fdq
fi
cd "$WORKDIR/deploy"
git remote set-url origin "$REPO_URL"

echo "==> Copying public/ to $DST_BRANCH"
find . -maxdepth 1 -mindepth 1 ! -name .git -exec rm -rf {} +
cp -a "$WORKDIR/source/public/." .
touch .nojekyll
git add -A

if git diff --cached --quiet; then
  echo "==> No output changes to deploy"
else
  git -c user.name="SENSEIXENUS" -c user.email="SENSEIXENUS@users.noreply.github.com" \
    commit -q -m "Deploy site $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "==> Pushing $DST_BRANCH"
  GIT_TERMINAL_PROMPT=0 git push "$AUTH_URL" "HEAD:refs/heads/$DST_BRANCH"
fi

echo "==> Done. Live: https://senseixenus.github.io/  (allow a few minutes for Pages cache)"
