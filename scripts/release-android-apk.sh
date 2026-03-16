#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APK_URL="${1:-${APK_URL:-}}"
OUTPUT_DIR="${2:-${OUTPUT_DIR:-$ROOT_DIR/dist/releases/android}}"

if [[ -z "$APK_URL" ]]; then
  echo "Usage: scripts/release-android-apk.sh <apk_url> [output_dir]"
  echo "Example: scripts/release-android-apk.sh https://expo.dev/artifacts/eas/xxxx.apk"
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
APK_FILE="$OUTPUT_DIR/kinsaep-pos-android-$STAMP.apk"
SHA_FILE="$APK_FILE.sha256"
RUNBOOK_FILE="$OUTPUT_DIR/RELEASE-ANDROID-$STAMP.md"

echo "Downloading APK..."
curl -L --fail "$APK_URL" -o "$APK_FILE"

if command -v sha256sum >/dev/null 2>&1; then
  CHECKSUM="$(sha256sum "$APK_FILE" | awk '{print $1}')"
else
  CHECKSUM="$(shasum -a 256 "$APK_FILE" | awk '{print $1}')"
fi

echo "$CHECKSUM  $(basename "$APK_FILE")" > "$SHA_FILE"

cat > "$RUNBOOK_FILE" <<RUNBOOK
# KINSAEP POS Android Release

- Release timestamp: $STAMP
- APK URL source: $APK_URL
- APK file: $(basename "$APK_FILE")
- SHA256: $CHECKSUM

## Install Instructions (Customer)
1. Copy APK to Android device.
2. Open the file and allow install from unknown sources (if prompted).
3. Install and open KINSAEP POS.
4. Login with production account.

## Verification Checklist
- [ ] App opens successfully
- [ ] Login works
- [ ] POS checkout works
- [ ] Orders page loads
- [ ] Shifts open/close works

## Files
- APK: $(basename "$APK_FILE")
- SHA256: $(basename "$SHA_FILE")
RUNBOOK

echo "Done."
echo "APK: $APK_FILE"
echo "SHA: $SHA_FILE"
echo "Runbook: $RUNBOOK_FILE"
