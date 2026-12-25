#!/bin/bash
# Stage everything, then undo any deletion of a file origin still ships.
set -e
cd /workspace/tantawe
MSG="${1:-تحديث الموقع}"
git add -A
DEL=$(git diff --cached --name-status origin/main | awk '$1=="D"{print $2}')
if [ -n "$DEL" ]; then
  echo "re-adding $(echo "$DEL" | wc -l) files that were missing locally:"
  echo "$DEL" | head -5
  git checkout origin/main -- $DEL
  git add -- $DEL
fi
LEFT=$(git diff --cached --name-status origin/main | awk '$1=="D"{print $2}' | wc -l)
echo "deletions still staged: $LEFT"
if [ "$LEFT" != "0" ]; then
  echo "ABORT"; exit 2
fi
git -c user.name="TANTAWE build" -c user.email="deploy@tantawe.local" commit -q -m "$MSG" || echo "nothing to commit"
git log --oneline -1
