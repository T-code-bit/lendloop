#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
SK=$(grep '^CLERK_SECRET_KEY=' .env.local | cut -d= -f2-)
# list existing
LIST=$(curl -sS https://api.clerk.com/v1/jwt_templates -H "Authorization: Bearer $SK")
echo "$LIST" | python3 -c "import json,sys; d=json.load(sys.stdin); print('existing:', [t.get('name') for t in d] if isinstance(d,list) else d)"
if echo "$LIST" | grep -q '"convex"'; then echo "convex template already exists"; exit 0; fi
RESP=$(curl -sS -X POST https://api.clerk.com/v1/jwt_templates -H "Authorization: Bearer $SK" -H 'Content-Type: application/json' -d '{"name":"convex","claims":{"aud":"convex"},"lifetime":3600,"allowed_clock_skew":5}')
echo "$RESP" | python3 -c "import json,sys; d=json.load(sys.stdin); print('created:', d.get('name'), d.get('id','')[:12], d.get('errors',''))"
