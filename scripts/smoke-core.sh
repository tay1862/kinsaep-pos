#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3007/v1}"
SMOKE_PHONE="${SMOKE_PHONE:-aphiluck}"
SMOKE_PASSWORD="${SMOKE_PASSWORD:-changeme123}"
SMOKE_WRITE="${SMOKE_WRITE:-0}"

NODE_BIN="${NODE_BIN:-$(command -v node || true)}"
if [[ -z "${NODE_BIN}" && -x "/opt/homebrew/bin/node" ]]; then
  NODE_BIN="/opt/homebrew/bin/node"
fi
if [[ -z "${NODE_BIN}" ]]; then
  echo "node runtime not found. Set NODE_BIN=/path/to/node"
  exit 1
fi

CURL_BIN="${CURL_BIN:-$(command -v curl || true)}"
if [[ -z "${CURL_BIN}" ]]; then
  echo "curl not found"
  exit 1
fi

TMP_BODY="$(mktemp)"
trap 'rm -f "${TMP_BODY}"' EXIT

json_get() {
  local expr="$1"
  "${NODE_BIN}" -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>{try{const j=JSON.parse(s);const v=(()=>${expr})();process.stdout.write(v==null?'':String(v));}catch{process.stdout.write('');}});"
}

echo "[1/5] Login as ${SMOKE_PHONE}"
LOGIN_JSON="$("${CURL_BIN}" -fsS -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"phone\":\"${SMOKE_PHONE}\",\"password\":\"${SMOKE_PASSWORD}\"}")"

TOKEN="$(printf '%s' "${LOGIN_JSON}" | json_get 'j?.data?.accessToken')"
if [[ -z "${TOKEN}" ]]; then
  echo "login failed or token missing"
  exit 1
fi

check_get() {
  local path="$1"
  local code
  code="$("${CURL_BIN}" -sS -o "${TMP_BODY}" -w "%{http_code}" \
    "${BASE_URL}${path}" -H "Authorization: Bearer ${TOKEN}")"
  if [[ "${code}" != "200" ]]; then
    echo "GET ${path} failed with ${code}"
    cat "${TMP_BODY}"
    exit 1
  fi
  echo "  OK GET ${path}"
}

echo "[2/5] Read-only endpoint checks"
check_get "/health"
check_get "/dashboard/stats"
check_get "/products?limit=1"
check_get "/orders?limit=1"
check_get "/customers?limit=1"
check_get "/shifts/active"
check_get "/stores/settings"

echo "[3/5] Shift status check"
ACTIVE_SHIFT_JSON="$("${CURL_BIN}" -fsS "${BASE_URL}/shifts/active" -H "Authorization: Bearer ${TOKEN}")"
ACTIVE_SHIFT_ID="$(printf '%s' "${ACTIVE_SHIFT_JSON}" | json_get 'j?.data?.id')"
if [[ -n "${ACTIVE_SHIFT_ID}" ]]; then
  echo "  active shift: ${ACTIVE_SHIFT_ID}"
else
  echo "  warning: no active shift (checkout will be blocked by design)"
fi

echo "[4/5] Optional write test"
if [[ "${SMOKE_WRITE}" == "1" ]]; then
  PRODUCT_JSON="$("${CURL_BIN}" -fsS "${BASE_URL}/products?limit=1" -H "Authorization: Bearer ${TOKEN}")"
  PRODUCT_ID="$(printf '%s' "${PRODUCT_JSON}" | json_get 'j?.data?.[0]?.id')"
  PRODUCT_PRICE="$(printf '%s' "${PRODUCT_JSON}" | json_get 'j?.data?.[0]?.price')"
  if [[ -z "${PRODUCT_ID}" || -z "${PRODUCT_PRICE}" ]]; then
    echo "cannot run write smoke: no product found"
    exit 1
  fi
  CREATE_CODE="$("${CURL_BIN}" -sS -o "${TMP_BODY}" -w "%{http_code}" \
    -X POST "${BASE_URL}/orders" \
    -H "Authorization: Bearer ${TOKEN}" \
    -H "Content-Type: application/json" \
    -d "{\"items\":[{\"productId\":\"${PRODUCT_ID}\",\"quantity\":1,\"unitPrice\":${PRODUCT_PRICE}}]}")"
  if [[ "${CREATE_CODE}" != "201" && "${CREATE_CODE}" != "200" ]]; then
    echo "POST /orders failed with ${CREATE_CODE}"
    cat "${TMP_BODY}"
    exit 1
  fi
  ORDER_ID="$(cat "${TMP_BODY}" | json_get 'j?.data?.id')"
  echo "  created open order: ${ORDER_ID}"
else
  echo "  skipped (set SMOKE_WRITE=1 to enable)"
fi

echo "[5/5] Done"
echo "core smoke checks passed"
