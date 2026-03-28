#!/bin/bash
set -e

REPO_NAME="aura-bot"
GITHUB_USERNAME="afalasi7"
DOKPLOY_URL="https://mydokploy.alfalasi.io"
DOKPLOY_API_KEY="hdlsUvEqUOgSetLTWPlmDEMMRFebhUndigdSEhaxHIHzbzknsHqVRCjucIClJqHz"
DOKPLOY_PROJECT_ID="UOPA-LX6BWkvS2yDrnsN-"
VPS_IP="31.97.137.195"
CF_ZONE_ID="d3721129a0cb3585698a4c09052ec0e5"
CF_API_TOKEN="ndM8ZwNBvoyiMLn9Z7JGdwmg_gLrXnqkV78djuCY"

echo "🤖 AURA Deploy Script"
echo "========================"

echo "📦 Pushing to GitHub..."
[ ! -d ".git" ] && git init
git add .
git commit -m "🤖 AURA deploy" 2>/dev/null || true
gh repo create "$GITHUB_USERNAME/$REPO_NAME" --public --source=. --remote=origin 2>/dev/null || true
git push -u origin main 2>/dev/null || git push origin main
echo "✅ GitHub done!"

echo "🔍 Checking Dokploy..."
APPS=$(curl -s "$DOKPLOY_URL/api/trpc/application.all" -H "x-api-key: $DOKPLOY_API_KEY")
APP_ID=$(echo $APPS | python3 -c "
import sys,json
data=json.load(sys.stdin)
apps=data.get('result',{}).get('data',{}).get('json',[])
for a in apps:
  if a.get('name')=='$REPO_NAME':
    print(a.get('applicationId',a.get('id','')))
    break
" 2>/dev/null)

if [ -z "$APP_ID" ]; then
  echo "📱 Creating app..."
  RES=$(curl -s -X POST "$DOKPLOY_URL/api/trpc/application.create" \
    -H "x-api-key: $DOKPLOY_API_KEY" -H "Content-Type: application/json" \
    -d "{\"json\":{\"name\":\"$REPO_NAME\",\"projectId\":\"$DOKPLOY_PROJECT_ID\",\"buildType\":\"dockerfile\",\"dockerfilePath\":\"./Dockerfile\",\"sourceType\":\"github\",\"repository\":\"$GITHUB_USERNAME/$REPO_NAME\",\"branch\":\"main\"}}")
  APP_ID=$(echo $RES | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('result',{}).get('data',{}).get('json',{}).get('applicationId',''))" 2>/dev/null)
  echo "✅ App created: $APP_ID"

  curl -s -X POST "$DOKPLOY_URL/api/trpc/domain.create" \
    -H "x-api-key: $DOKPLOY_API_KEY" -H "Content-Type: application/json" \
    -d "{\"json\":{\"applicationId\":\"$APP_ID\",\"host\":\"$REPO_NAME.alfalasi.io\",\"port\":3000,\"https\":true,\"path\":\"/\",\"certManager\":\"letsencrypt\"}}" > /dev/null

  curl -s -X POST "https://api.cloudflare.com/client/v4/zones/$CF_ZONE_ID/dns_records" \
    -H "Authorization: Bearer $CF_API_TOKEN" -H "Content-Type: application/json" \
    -d "{\"type\":\"A\",\"name\":\"$REPO_NAME.alfalasi.io\",\"content\":\"$VPS_IP\",\"ttl\":1,\"proxied\":true}" > /dev/null
  echo "✅ Domain + DNS set!"
fi

echo "🚀 Deploying..."
curl -s -X POST "$DOKPLOY_URL/api/trpc/application.deploy" \
  -H "x-api-key: $DOKPLOY_API_KEY" -H "Content-Type: application/json" \
  -d "{\"json\":{\"applicationId\":\"$APP_ID\"}}" > /dev/null

echo ""
echo "================================"
echo "✅ AURA is LIVE!"
echo "👉 https://$REPO_NAME.alfalasi.io"
echo "================================"
echo "⚠️  Add env vars in Dokploy UI!"
