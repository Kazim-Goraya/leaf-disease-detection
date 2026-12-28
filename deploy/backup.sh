#!/usr/bin/env bash
# Nightly backup: database dump + CropPulse photos -> S3.
# Usage: deploy/backup.sh s3://your-bucket-name
# Needs the AWS CLI and an IAM role on the EC2 instance that allows s3:PutObject on the bucket.
set -euo pipefail
BUCKET="${1:?Usage: backup.sh s3://bucket-name}"
cd "$(dirname "$0")/.."
STAMP=$(date -u +%Y-%m-%d_%H%M)
COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml"

# 1. Database (compressed custom format, restore with pg_restore)
$COMPOSE exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "/tmp/phytoscan_$STAMP.dump"
aws s3 cp "/tmp/phytoscan_$STAMP.dump" "$BUCKET/db/phytoscan_$STAMP.dump" --only-show-errors
rm -f "/tmp/phytoscan_$STAMP.dump"

# 2. Photos (only new or changed files are uploaded)
VOLUME=$(docker volume ls -q --filter name=_uploads | head -n1)
docker run --rm -v "$VOLUME":/uploads:ro -v /tmp/phytoscan_uploads:/out alpine \
  sh -c 'rm -rf /out/* && cp -a /uploads/. /out/'
aws s3 sync /tmp/phytoscan_uploads "$BUCKET/uploads/" --only-show-errors
rm -rf /tmp/phytoscan_uploads

echo "Backup $STAMP done"
