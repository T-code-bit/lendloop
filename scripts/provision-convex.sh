#!/bin/bash
set -euo pipefail
mkdir -p ~/.config/lendloop; chmod 700 ~/.config/lendloop
STORE=~/.config/lendloop/convex-agent.json
if [ ! -f "$STORE" ]; then
  curl -sS https://auth.convex.dev/agent/identity -H 'Content-Type: application/json' -d '{"type":"anonymous"}' > "$STORE"
  chmod 600 "$STORE"
fi
ASSERTION=$(python3 -c "import json;print(json.load(open('$HOME/.config/lendloop/convex-agent.json'))['identity']['assertion'])")
CRED=$(curl -sS https://auth.convex.dev/oauth2/token -H 'Content-Type: application/x-www-form-urlencoded' -d grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer --data-urlencode "assertion=$ASSERTION")
TOKEN=$(printf '%s' "$CRED" | python3 -c "import json,sys;print(json.load(sys.stdin)['access_token'])")
PROV=$(curl -sS -X POST https://api.convex.dev/api/agents/provision -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{}')
printf '%s\n' "$PROV" | python3 -m json.tool
DEP=$(printf '%s' "$PROV" | python3 -c "import json,sys;print(json.load(sys.stdin)['deployment']['name'])")
KEYRESP=$(curl -sS -X POST "https://api.convex.dev/v1/deployments/$DEP/create_deploy_key" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"name":"agent","allowedActions":["deployment:deploy","deployment:env:view","deployment:env:write","deployment:data:view","deployment:data:write"]}')
PROV="$PROV" KEYRESP="$KEYRESP" python3 - <<'PY'
import json,os
prov=json.loads(os.environ['PROV']); key=json.loads(os.environ['KEYRESP'])
out=os.path.expanduser('~/.config/lendloop/convex-prov.json')
json.dump({'prov':prov,'deployKey':key.get('deployKey')}, open(out,'w')); os.chmod(out,0o600)
print('deploy key saved:', bool(key.get('deployKey')), key.get('code',''))
PY
