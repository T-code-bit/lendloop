#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import json, subprocess
env={}
for line in open('.env.local'):
    if '=' in line and not line.startswith('#'):
        k,v=line.strip().split('=',1); env[k]=v
keys=['NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY','CLERK_SECRET_KEY','NEXT_PUBLIC_CONVEX_URL','NEXT_PUBLIC_CONVEX_SITE_URL',
'NEXT_PUBLIC_CLERK_SIGN_IN_URL','NEXT_PUBLIC_CLERK_SIGN_UP_URL','NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL','NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL']
for k in keys:
    if k not in env: continue
    args={'idOrName':'prj_UD7MjOyltf7OEa5peUWt5jHHE0nD','teamId':'team_bLEPF65LUEa17DFojQNfdvoy',
          'requestBody':{'key':k,'value':env[k],'type':'encrypted' if 'SECRET' in k else 'plain','target':['production','preview','development']}}
    r=subprocess.run(['/opt/hatch/bin/vercel','call-tool','--name','create_project_env','--arguments-json',json.dumps(args)],capture_output=True,text=True)
    ok='error' not in r.stdout.lower()[:200]
    print(k, 'set' if r.returncode==0 else f'rc={r.returncode}', r.stdout[:160].replace(env[k],'***') if r.returncode else '')
PY
