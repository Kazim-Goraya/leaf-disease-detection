#!/usr/bin/env bash
# Pull the latest code and restart with the production settings.
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker image prune -f
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
