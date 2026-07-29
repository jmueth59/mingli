#!/usr/bin/env bash
# Authenticated prod smoke for mingli.dev.
#
# Required:
#   SMOKE_SESSION_COOKIE=<mingli_session value OR "mingli_session=value">
#
# Stable checks only by default:
#   - session is valid
#   - /api/user/credits returns user credit/subscription status
#   - /api/bazi/cast returns known baseline pillars
#   - late-Zi bazi uses next day pillar
#   - true solar time adjusts a boundary hour and requires longitude
#   - /api/naming/suggest uses the same true solar time correction
#   - invalid Gregorian date is rejected as 400
#   - /api/ziwei/cast early-Zi and late-Zi produce different star placement
#
# Optional AI streaming check:
#   RUN_AI_SMOKE=1
# This can consume provider quota/credits and may be flaky due to AI latency, so it is not
# enabled on every push.

set -uo pipefail

BASE="${SMOKE_BASE_URL:-https://mingli.dev}"
RAW_COOKIE="${SMOKE_SESSION_COOKIE:-}"
PASS=0
FAIL=0
RESULTS=()

if [[ -z "$RAW_COOKIE" ]]; then
  echo "SMOKE_SESSION_COOKIE is required for authenticated smoke." >&2
  exit 2
fi

if [[ "$RAW_COOKIE" == mingli_session=* ]]; then
  COOKIE="$RAW_COOKIE"
else
  COOKIE="mingli_session=$RAW_COOKIE"
fi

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

assert_nonempty() {
  local name="$1" actual="$2"
  if [[ -n "$actual" && "$actual" != "null" && "$actual" != "undefined" ]]; then
    PASS=$((PASS+1))
    RESULTS+=("✓ $name")
  else
    FAIL=$((FAIL+1))
    RESULTS+=("✗ $name  (empty)")
  fi
}

json_get() {
  local json="$1" path="$2"
  JSON_PAYLOAD="$json" JSON_PATH="$path" node <<'NODE'
const data = JSON.parse(process.env.JSON_PAYLOAD || '{}');
const path = (process.env.JSON_PATH || '').split('.').filter(Boolean);
let cur = data;
for (const key of path) cur = cur == null ? undefined : cur[key];
if (Array.isArray(cur)) console.log(cur.join('|'));
else if (cur && typeof cur === 'object') console.log(JSON.stringify(cur));
else if (cur !== undefined && cur !== null) console.log(String(cur));
NODE
}

json_eval() {
  local json="$1" code="$2"
  JSON_PAYLOAD="$json" JSON_CODE="$code" node <<'NODE'
const data = JSON.parse(process.env.JSON_PAYLOAD || '{}');
const fn = new Function('data', process.env.JSON_CODE || 'return "";');
const result = fn(data);
if (Array.isArray(result)) console.log(result.join('|'));
else if (result && typeof result === 'object') console.log(JSON.stringify(result));
else if (result !== undefined && result !== null) console.log(String(result));
NODE
}

get_body() {
  curl -sS --fail-with-body \
    -H "Cookie: $COOKIE" \
    --max-time 20 \
    "$@"
}

get_status() {
  curl -sS -o /dev/null -w "%{http_code}" \
    -H "Cookie: $COOKIE" \
    --max-time 20 \
    "$@"
}

post_body() {
  local url="$1" body="$2"
  curl -sS --fail-with-body \
    -X POST "$url" \
    -H 'Content-Type: application/json' \
    -H "Cookie: $COOKIE" \
    --data "$body" \
    --max-time 30
}

post_status() {
  local url="$1" body="$2"
  curl -sS -o /dev/null -w "%{http_code}" \
    -X POST "$url" \
    -H 'Content-Type: application/json' \
    -H "Cookie: $COOKIE" \
    --data "$body" \
    --max-time 30
}

echo "==> Authenticated smoke against $BASE"

# --- 1. Session is valid ---
me_body="$(get_body "$BASE/api/auth/me")" || {
  echo "GET /api/auth/me failed" >&2
  exit 1
}
assert_nonempty "GET /api/auth/me returns authenticated user id" "$(json_get "$me_body" "user.id")"

# --- 2. Credits status is available ---
credits_body="$(get_body "$BASE/api/user/credits")" || {
  echo "GET /api/user/credits failed" >&2
  exit 1
}
assert "GET /api/user/credits ok=true" "$(json_get "$credits_body" "ok")" "true"
assert_nonempty "GET /api/user/credits returns creditsRemaining" "$(json_get "$credits_body" "creditsRemaining")"
assert_nonempty "GET /api/user/credits returns referralUrl" "$(json_get "$credits_body" "referralUrl")"

# --- 3. Bazi cast known baseline ---
bazi_1979="$(post_body "$BASE/api/bazi/cast" '{"year":1979,"month":5,"day":4,"hour":6,"minute":0,"gender":"male","question":"smoke bazi baseline"}')" || {
  echo "POST /api/bazi/cast baseline failed" >&2
  exit 1
}
assert "Bazi 1979 year pillar" "$(json_get "$bazi_1979" "bazi.fourPillars.year.ganzhi")" "己未"
assert "Bazi 1979 month pillar" "$(json_get "$bazi_1979" "bazi.fourPillars.month.ganzhi")" "戊辰"
assert "Bazi 1979 day pillar" "$(json_get "$bazi_1979" "bazi.fourPillars.day.ganzhi")" "辛未"
assert "Bazi 1979 hour pillar" "$(json_get "$bazi_1979" "bazi.fourPillars.hour.ganzhi")" "辛卯"

# --- 4. Bazi late-Zi day-pillar pivot ---
bazi_late_zi="$(post_body "$BASE/api/bazi/cast" '{"year":2024,"month":1,"day":1,"hour":23,"minute":0,"gender":"male","question":"smoke late zi"}')" || {
  echo "POST /api/bazi/cast late-Zi failed" >&2
  exit 1
}
assert "Bazi late-Zi day pillar uses next day" "$(json_get "$bazi_late_zi" "bazi.fourPillars.day.ganzhi")" "乙丑"
assert "Bazi late-Zi keeps Zi hour pillar" "$(json_get "$bazi_late_zi" "bazi.fourPillars.hour.ganzhi")" "丙子"

# --- 5. Bazi true solar time boundary ---
bazi_true_solar="$(post_body "$BASE/api/bazi/cast" '{"year":2024,"month":1,"day":1,"hour":1,"minute":10,"gender":"male","trueSolarTime":true,"longitude":104.07,"question":"smoke true solar"}')" || {
  echo "POST /api/bazi/cast true-solar failed" >&2
  exit 1
}
assert "Bazi true-solar original input hour retained" "$(json_get "$bazi_true_solar" "bazi.inputSolar.hour")" "1"
assert "Bazi true-solar adjusted hour" "$(json_get "$bazi_true_solar" "bazi.solar.hour")" "0"
assert "Bazi true-solar adjusted minute" "$(json_get "$bazi_true_solar" "bazi.solar.minute")" "3"
assert "Bazi true-solar hour pillar changes to Zi" "$(json_get "$bazi_true_solar" "bazi.fourPillars.hour.ganzhi")" "甲子"
assert "Bazi true-solar longitude correction" "$(json_get "$bazi_true_solar" "bazi.timeAdjustment.longitudeCorrectionMinutes")" "-63.72"

assert "Bazi true-solar missing longitude returns 400" \
  "$(post_status "$BASE/api/bazi/cast" '{"year":2024,"month":1,"day":1,"hour":1,"minute":10,"gender":"male","trueSolarTime":true}')" "400"

# --- 6. Naming true solar time matches Bazi correction ---
naming_true_solar="$(post_body "$BASE/api/naming/suggest" '{"surname":"赵","year":2024,"month":1,"day":1,"hour":1,"minute":10,"gender":"male","trueSolarTime":true,"longitude":104.07,"question":"smoke naming true solar"}')" || {
  echo "POST /api/naming/suggest true-solar failed" >&2
  exit 1
}
assert "Naming true-solar adjusted hour" "$(json_get "$naming_true_solar" "solar.hour")" "0"
assert "Naming true-solar adjusted minute" "$(json_get "$naming_true_solar" "solar.minute")" "3"
assert "Naming true-solar dayMaster matches Bazi" "$(json_get "$naming_true_solar" "bazi.dayMaster")" "甲"
assert "Naming true-solar useGod matches Bazi" "$(json_get "$naming_true_solar" "bazi.useGod")" "金 (克)"
assert "Naming true-solar longitude correction" "$(json_get "$naming_true_solar" "timeAdjustment.longitudeCorrectionMinutes")" "-63.72"

naming_default_location="$(post_body "$BASE/api/naming/suggest" '{"surname":"赵","year":2024,"month":1,"day":1,"hour":1,"minute":10,"gender":"male","trueSolarTime":true,"question":"smoke naming default longitude"}')" || {
  echo "POST /api/naming/suggest default-longitude failed" >&2
  exit 1
}
assert "Naming true-solar defaults to the product longitude" \
  "$(json_get "$naming_default_location" "timeAdjustment.longitude")" "121.47"

# --- 7. Invalid Gregorian date is 400, not 500 ---
assert "Bazi invalid Gregorian date returns 400" \
  "$(post_status "$BASE/api/bazi/cast" '{"year":2023,"month":2,"day":29,"hour":12,"minute":0,"gender":"male"}')" "400"

# --- 8. Ziwei early-Zi and late-Zi differ ---
ziwei_early="$(post_body "$BASE/api/ziwei/cast" '{"year":2024,"month":1,"day":1,"hour":0,"gender":"male"}')" || {
  echo "POST /api/ziwei/cast early-Zi failed" >&2
  exit 1
}
ziwei_late="$(post_body "$BASE/api/ziwei/cast" '{"year":2024,"month":1,"day":1,"hour":12,"gender":"male"}')" || {
  echo "POST /api/ziwei/cast late-Zi failed" >&2
  exit 1
}
early_signature="$(json_eval "$ziwei_early" 'const ming = data.palaces.find(p => p.isMingGong); return `${data.ziweiPos}:${(ming?.stars || []).map(s => s.name).join(",")}`;')"
late_signature="$(json_eval "$ziwei_late" 'const ming = data.palaces.find(p => p.isMingGong); return `${data.ziweiPos}:${(ming?.stars || []).map(s => s.name).join(",")}`;')"
if [[ "$early_signature" != "$late_signature" ]]; then
  PASS=$((PASS+1))
  RESULTS+=("✓ Ziwei early-Zi and late-Zi signatures differ")
else
  FAIL=$((FAIL+1))
  RESULTS+=("✗ Ziwei early-Zi and late-Zi signatures are identical ($early_signature)")
fi

# --- 9. Optional AI stream smoke ---
if [[ "${RUN_AI_SMOKE:-0}" == "1" ]]; then
  ai_status="$(post_status "$BASE/api/ziwei-skill/analyze" '{"mode":"bazi","birth":{"year":1979,"month":5,"day":4,"hour":6,"minute":0,"gender":"male"},"question":"smoke test"}')"
  if [[ "$ai_status" == "200" || "$ai_status" == "402" || "$ai_status" == "503" ]]; then
    PASS=$((PASS+1))
    RESULTS+=("✓ Optional AI smoke returned controlled status HTTP $ai_status")
  else
    FAIL=$((FAIL+1))
    RESULTS+=("✗ Optional AI smoke returned unexpected HTTP $ai_status")
  fi
else
  RESULTS+=("↷ Optional AI stream smoke skipped (set RUN_AI_SMOKE=1)")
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
