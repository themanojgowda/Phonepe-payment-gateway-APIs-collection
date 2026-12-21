#!/usr/bin/env bash
# Creates (if missing) an Android emulator and an iOS simulator, boots them and
# runs the app on both so the PhonePe SDK payment flow can be tested.
#
# Prereqs: Flutter on PATH; Android Studio SDK (cmdline-tools) for Android; Xcode for iOS.
# Usage:   tool/test-devices.sh [android|ios|both]   (default: both)
#   API_BASE_URL / MOBILE_API_KEY env vars are forwarded as --dart-define.
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET="${1:-both}"
AVD_NAME="phonepe_test_pixel"
SIM_NAME="PhonePe Test iPhone"
DEFINES=()
[ -n "${API_BASE_URL:-}" ] && DEFINES+=("--dart-define=API_BASE_URL=$API_BASE_URL")
[ -n "${MOBILE_API_KEY:-}" ] && DEFINES+=("--dart-define=MOBILE_API_KEY=$MOBILE_API_KEY")

android() {
  local sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
  local avdmanager="$sdk/cmdline-tools/latest/bin/avdmanager" sdkmanager="$sdk/cmdline-tools/latest/bin/sdkmanager"
  [ -x "$avdmanager" ] || { echo "Android cmdline-tools not found in $sdk (install via Android Studio SDK Manager)"; return 1; }
  local arch; arch="$([ "$(uname -m)" = arm64 ] && echo arm64-v8a || echo x86_64)"
  local image="system-images;android-35;google_apis_playstore;$arch"
  if ! "$sdk/emulator/emulator" -list-avds | grep -qx "$AVD_NAME"; then
    yes | "$sdkmanager" --install "$image" "emulator" "platform-tools" >/dev/null
    echo no | "$avdmanager" create avd -n "$AVD_NAME" -k "$image" -d pixel_7
  fi
  echo "Booting Android emulator $AVD_NAME ..."
  flutter emulators --launch "$AVD_NAME"
  "$sdk/platform-tools/adb" wait-for-device
  flutter run -d emulator "${DEFINES[@]}"
}

ios() {
  xcrun simctl list devices | grep -q "$SIM_NAME" || {
    local rt
    rt="$(xcrun simctl list runtimes -j | python3 -c "import sys,json;r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and 'iOS' in x['name']];print(r[-1]['identifier'])")"
    xcrun simctl create "$SIM_NAME" "iPhone 16" "$rt"
  }
  echo "Booting iOS simulator $SIM_NAME ..."
  xcrun simctl boot "$SIM_NAME" 2>/dev/null || true
  open -a Simulator
  flutter run -d "$(xcrun simctl list devices | grep "$SIM_NAME" | grep -oE '[0-9A-F-]{36}' | head -1)" "${DEFINES[@]}"
}

case "$TARGET" in
  android) android ;;
  ios) ios ;;
  both) android & ios & wait ;;
  *) echo "usage: $0 [android|ios|both]"; exit 2 ;;
esac
