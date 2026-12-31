#!/usr/bin/env bash
# SideStore 등 재서명 도구용 서명 없는 Release IPA를 만든다.
# 결과물: dist/mobileid.ipa
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DERIVED="$ROOT/ios/build/ipa"
STAGING="$ROOT/dist/ipa-staging"
OUT="$ROOT/dist/mobileid.ipa"

cd "$ROOT"

if [ ! -d ios/app.xcworkspace ]; then
  CI=1 npx expo prebuild --platform ios
fi

xcodebuild \
  -workspace ios/app.xcworkspace \
  -scheme app \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -derivedDataPath "$DERIVED" \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  build

APP="$(find "$DERIVED/Build/Products/Release-iphoneos" -maxdepth 1 -name '*.app' | head -1)"
if [ -z "$APP" ]; then
  echo "빌드된 .app을 찾지 못했습니다." >&2
  exit 1
fi

rm -rf "$STAGING" "$OUT"
mkdir -p "$STAGING/Payload"
cp -R "$APP" "$STAGING/Payload/"
(cd "$STAGING" && zip -qry "$OUT" Payload)
rm -rf "$STAGING"

echo "IPA 생성 완료: $OUT"
