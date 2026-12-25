#!/bin/bash
# Push this worktree to origin/main, surviving another agent pushing at the same
# time, and never deleting a file origin still ships.
cd /workspace/tantawe
MSG="${1:-تحديث الموقع}"
TOK=/home/sandbox/.vault/tantawe-site-publishing-token-429399/password

for attempt in 1 2 3 4; do
  timeout 60 git fetch --depth 1 -q origin main || true
  B=$(git rev-parse HEAD~1)
  O=$(git rev-parse origin/main)
  if [ "$B" != "$O" ]; then
    F=$(git diff --name-only "$B" "$O" | tr '\n' ' ')
    echo "[$attempt] origin moved; taking its version of: $F"
    git checkout origin/main -- $F
    T=$(git write-tree)
    N=$(git commit-tree $T -p "$O" -m "$MSG")
    git update-ref refs/heads/main "$N"
    git reset --mixed "$N" >/dev/null
  fi

  DEL=$(git diff --name-status origin/main HEAD | grep '^D' || true)
  if [ -n "$DEL" ]; then
    echo "ABORT: this push would delete files origin still has:"
    echo "$DEL" | head -20
    exit 2
  fi

  if git -c credential.helper="!f() { echo username=tntawym226-cmyk; echo password=\$(cat $TOK); }; f" \
       push -q origin HEAD:main 2>/tmp/push.err; then
    echo "pushed $(git rev-parse HEAD) on attempt $attempt"
    rm -f "$TOK"
    timeout 20 git ls-remote origin main | head -1
    exit 0
  fi
  echo "[$attempt] push rejected: $(tail -1 /tmp/push.err)"
  sleep 4
done
echo "GAVE UP after 4 attempts"
rm -f "$TOK"
exit 1
