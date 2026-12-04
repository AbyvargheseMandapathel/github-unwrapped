#!/usr/bin/env bash
# Nightly backup for the Docker setup: Postgres dump + Redis snapshot, kept 14 days.
# Cron (on the VPS, from the repo root):  0 3 * * * cd /srv/git-wrapped && deploy/backup.sh >> /var/log/wrapped-backup.log 2>&1
# Off-site copy: set REMOTE=user@host:/backups/git-wrapped (rsync over ssh).
set -euo pipefail
DEST=${DEST:-/var/backups/git-wrapped}; KEEP_DAYS=${KEEP_DAYS:-14}
C="docker compose -f deploy/docker-compose.yml"
mkdir -p "$DEST"; stamp=$(date +%Y-%m-%d_%H%M)
$C exec -T postgres pg_dump -U wrapped -Fc wrapped > "$DEST/postgres-$stamp.dump"
$C exec -T redis sh -c 'redis-cli -a "$REDIS_PASSWORD" --no-auth-warning BGSAVE >/dev/null; sleep 5; cat /data/dump.rdb' > "$DEST/redis-$stamp.rdb" || true
find "$DEST" -type f -mtime +"$KEEP_DAYS" -delete
[ -n "${REMOTE:-}" ] && rsync -a "$DEST/" "$REMOTE/"
echo "$(date -Is) backup ok ($stamp)"
