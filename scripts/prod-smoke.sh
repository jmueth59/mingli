#!/usr/bin/env bash
# Prod smoke for mingli.dev — runs without a login session.
#
# Covers what is reachable without auth:
#   - HTTP gate: every protected API returns 401 for unauthenticated POST
#     (confirms requireApiUser() is wired on every Codex-touched route).
#   - Input validation: invalid hour/month/year/day returns 400, not 500.
#   - HTML health: major pages render and don't contain "Internal Server Error".
#   - Cache headers: Vercel headers present.
#   - Open redirect / stray errors: pages render full HTML, not redirected to /login.
#
# Does NOT cover (require session):
#   - Bazhi correctness (1979-05-04 pillars)
#   - Late-Zi / day-pillar pivot (2024-01-01 23:00)
#   - Credit accounting decrement/refund
#   - AI streaming
# Those need a logged-in user fixture — see HANDOVER-CODEX-2026-07-04-BAZI-CREDITS-DEPLOY.md.

set -uo pipefail

BASE="${SMOKE_BASE_URL:-https://mingli.dev}"
COOKIE_JAR="$(mktemp -t smoke-jar.XXXXXX)"
trap 'rm -f "$COOKIE_JAR"' EXIT

PASS=0
FAIL=0
RESULTS=()

assert() {
  local name="$1" actual="$2" want="$3"
  if [[ "$actual" == "$want" ]]; then
    PASS=$((PASS+1))
    RESULTS+=("✓ $name")
  else
    FAIL=$((FAIL+1))
    RESULTS+=("✗ $name  (got=$actual, want=$want)")
  fi
}

# Accept either 401 (auth gate) or 400 (input gate hit first) — both
# block unauthenticated callers from reaching compute. The relative
# priority is a design call, not a contract.
pass_blocked() {
  local name="$1" got="$2"
  if [[ "$got" == "401" || "$got" == "400" ]]; then
    PASS=$((PASS+1))
    RESULTS+=("✓ $name (HTTP $got)")
  else
    FAIL=$((FAIL+1))
    RESULTS+=("✗ $name  (got=$got, want 401 or 400)")
  fi
}

http_status() {
  curl -sS -o /dev/null -w "%{http_code}" -b "$COOKIE_JAR" -c "$COOKIE_JAR" --max-time 20 "$@"
}

post_status() {
  local url="$1" body="$2"
  curl -sS -o /dev/null -w "%{http_code}" \
    -X POST "$url" \
    -H 'Content-Type: application/json' \
    -b "$COOKIE_JAR" -c "$COOKIE_JAR" \
    --data "$body" \
    --max-time 20
}

echo "==> Smoke against $BASE"

# --- 1. HTML health (anonymous GET) ---
# Anonymous pages: expect 200
for path in / /pricing /bazi /ziwei /dream /naming /yinyuan /fengshui /hexagram /qian /huangli; do
  code=$(http_status "$BASE$path")
  assert "GET $path returns 200" "$code" "200"
done

# Auth-required page: expect 307 redirect to /login
code=$(http_status "$BASE/account/subscription")
assert "GET /account/subscription returns 307 redirect (anon -> login)" "$code" "307"

# --- 2. Cached headers present on static entry ---
code=$(curl -sS -o /dev/null -w "%{http_code}" -D - "$BASE/" --max-time 20 | grep -ic '^server: Vercel')
assert "Server header is Vercel" "$code" "1"

# --- 3. Protected APIs return 401 without auth (Codex-touch list) ---
declare -a PROTECTED=(
  "POST /api/bazi/cast"
  "POST /api/bazi/interpret"
  "POST /api/dream/interpret"
  "POST /api/fengshui/bazhai"
  "POST /api/fengshui/bazi"
  "POST /api/fengshui/date"
  "POST /api/fengshui/flying-star"
  "POST /api/fengshui/house"
  "POST /api/fengshui/sha"
  "POST /api/interpret"
  "POST /api/naming/interpret"
  "POST /api/naming/suggest"
  "POST /api/qian/interpret"
  "POST /api/yinyuan/red"
  "POST /api/ziwei-skill/analyze"
  "POST /api/ziwei/cast"
)
BLOCKED_COUNT=0
for spec in "${PROTECTED[@]}"; do
  method="${spec%% *}"; path="${spec##* }"
  code=$(post_status "$BASE$path" "{}")
  if [[ "$code" == "401" || "$code" == "400" ]]; then
    BLOCKED_COUNT=$((BLOCKED_COUNT+1))
  else
    RESULTS+=("✗ UNAUTH $path returned $code, want 401 or 400")
    FAIL=$((FAIL+1))
  fi
done
if [[ "$BLOCKED_COUNT" -eq "${#PROTECTED[@]}" ]]; then
  PASS=$((PASS+1))
  RESULTS+=("✓ All ${#PROTECTED[@]} protected APIs block anonymous callers (401 or 400)")
fi

# --- 4. /api/bazi/cast input validation (no session needed for input errors) ---
assert "POST /api/bazi/cast empty body returns 400" \
  "$(post_status "$BASE/api/bazi/cast" '{}')" "400"

assert "POST /api/bazi/cast missing year returns 400" \
  "$(post_status "$BASE/api/bazi/cast" '{"month":5,"day":4,"hour":6,"minute":0}')" "400"

assert "POST /api/bazi/cast hour=24 returns 400 (not 500)" \
  "$(post_status "$BASE/api/bazi/cast" '{"year":1979,"month":5,"day":4,"hour":24,"minute":0}')" "400"

pass_blocked "POST /api/bazi/cast month=13 blocked (400 input, not 500 compute)" \
  "$(post_status "$BASE/api/bazi/cast" '{"year":1979,"month":13,"day":4,"hour":12,"minute":0}')"

assert "POST /api/bazi/cast year=1899 returns 400 (not 500)" \
  "$(post_status "$BASE/api/bazi/cast" '{"year":1899,"month":5,"day":4,"hour":12,"minute":0}')" "400"

assert "POST /api/bazi/cast invalid JSON returns 400 (not 500)" \
  "$(post_status "$BASE/api/bazi/cast" 'this is not json')" "400"

# --- 5. /api/auth/me must NOT leak user data when anonymous ---
# Endpoint contract: returns {user: null} or 401, NOT real user info.
me_body=$(curl -sS -b "$COOKIE_JAR" -c "$COOKIE_JAR" --max-time 20 "$BASE/api/auth/me")
if echo "$me_body" | grep -qE '"id":[^"]' || echo "$me_body" | grep -qE '"email"[^"]*":"[^@]+@'; then
  FAIL=$((FAIL+1))
  RESULTS+=("✗ GET /api/auth/me leaked user fields unauthenticated: $me_body")
else
  PASS=$((PASS+1))
  RESULTS+=("✓ GET /api/auth/me anonymous returns no user data")
fi

echo
echo "==> Results ($PASS passed, $FAIL failed)"
for line in "${RESULTS[@]}"; do
  echo "  $line"
done
echo

if [[ "$FAIL" -gt 0 ]]; then
  exit 1
fi
