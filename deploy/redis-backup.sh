#!/usr/bin/env bash
# Daily Redis backup for Git Wrapped. Keeps 14 days locally; optionally copies off the VPS.
# Install:  sudo cp deploy/redis-backup.sh /usr/local/bin/ && sudo chmod +x /usr/local/bin/redis-backup.sh
# Cron:     0 3 * * * REDISCLI_AUTH=yourpassword /usr/local/bin/redis-backup.sh >> /var/log/redis-backup.log 2>&1
# Off-site (recommended): set REMOTE, e.g. REMOTE=user@backup-host:/backups/git-wrapped  (uses rsync over ssh)
set -euo pipefail

DEST=${DEST:-/var/backups/redis}
KEEP_DAYS=${KEEP_DAYS:-14}
mkdir -p "$DEST"
stamp=$(date +%Y-%m-%d_%H%M)

# Ask Redis for a fresh snapshot and wait until it finishes.
before=$(redis-cli LASTSAVE)
redis-cli BGSAVE >/dev/null
for _ in $(seq 1 60); do
  sleep 2
  [ "$(redis-cli LASTSAVE)" != "$before" ] && break
done

dir=$(redis-cli CONFIG GET dir | tail -1)
cp "$dir/dump.rdb" "$DEST/dump-$stamp.rdb"
gzip -f "$DEST/dump-$stamp.rdb"

# Human-readable copy of the money records too.
year=$(date +%Y)
redis-cli GET "slots:$year" > "$DEST/slots-$year-$stamp.json" || true
redis-cli LRANGE "payments:$year" 0 -1 > "$DEST/payments-$year-$stamp.jsonl" || true

find "$DEST" -type f -mtime +"$KEEP_DAYS" -delete
[ -n "${REMOTE:-}" ] && rsync -a "$DEST/" "$REMOTE/"
echo "$(date -Is) backup ok: $DEST/dump-$stamp.rdb.gz"
