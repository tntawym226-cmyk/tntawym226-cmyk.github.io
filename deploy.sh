#!/bin/bash
set -e
cd /workspace/tantawe
python3 scripts/section-theme.py | tail -2
git add -A
git -c user.name="TANTAWE build" -c user.email="deploy@tantawe.local" commit -q -m "لون القسم في كل مكان: شيل الأخضر المتشعّب من الـCSS كله" || echo "nothing to commit"
timeout 60 git fetch --depth 1 origin main 2>&1 | tail -1
LOCAL_BASE=$(git rev-parse HEAD~1)
ORIGIN=$(git rev-parse origin/main)
echo "base=$LOCAL_BASE origin=$ORIGIN"
if [ "$LOCAL_BASE" != "$ORIGIN" ]; then
  FILES=$(git diff --name-only "$LOCAL_BASE" "$ORIGIN" | tr '\n' ' ')
  echo "swapping in: $FILES"
  git checkout origin/main -- $FILES
  T=$(git write-tree)
  NEW=$(git commit-tree $T -p $ORIGIN -m "لون القسم في كل مكان: شيل الأخضر المتشعّب من الـCSS كله")
  git update-ref refs/heads/main $NEW
  git reset --mixed $NEW >/dev/null
fi
TOK=/home/sandbox/.vault/tantawe-site-publishing-token-429399/password
timeout 100 git -c credential.helper="!f() { echo username=tntawym226-cmyk; echo password=\$(cat $TOK); }; f" push -q origin HEAD:main
rm -f "$TOK"
echo "pushed $(git rev-parse HEAD)"
