#!/bin/sh
# The gate that runs where the site is actually published.
#
# A pre-push hook only guards the clone that has it configured, and this
# environment passes core.hooksPath=/dev/null on the git command line, so hooks
# never fire at all. The guard therefore belongs in the deploy build: if it
# fails, the deploy fails, and no clone, no agent and no setting can publish a
# page that lost something.
#
# Cloudflare Pages build command:  bash scripts/deploy_check.sh
set -e
cd "$(dirname "$0")/.."

echo "== page_guard: every page still carries its identifiers =="
python3 scripts/page_guard.py --check

echo "== head_guard: every page carries the shared head block =="
python3 scripts/head_guard.py --check

echo "== js_check: every .js file in the repo parses =="
python3 scripts/js_check.py

echo "== salary_check: the salary calculator prints a number, not a dash =="
python3 scripts/salary_check.py

echo "== overtime_check: the sunset the overtime calculator pays on is still right =="
python3 scripts/overtime_check.py

echo "== build note: the last build finished, at this commit =="
python3 scripts/build_note_check.py

echo "== version: the app version and the served version agree =="
python3 scripts/bump_version.py --check

echo "== sitemap: whole, and listing every chapter the catalog has =="
python3 scripts/sitemap_check.py

echo "deploy_check: ok"
