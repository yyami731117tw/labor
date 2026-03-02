#!/usr/bin/env bash
# Simple S3 backup script: sync bucket to local folder or another bucket
# Requires AWS CLI v2 configured with appropriate credentials or env vars.

set -euo pipefail

BUCKET=${1:-${S3_BUCKET:-}}
DEST=${2:-./s3_backup}

if [ -z "$BUCKET" ]; then
  echo "Usage: $0 <bucket-name> [dest-dir]"
  exit 1
fi

mkdir -p "$DEST"
echo "Syncing s3://$BUCKET -> $DEST"
aws s3 sync "s3://$BUCKET" "$DEST" --delete
echo "Backup complete: $DEST"
