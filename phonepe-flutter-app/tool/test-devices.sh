#!/usr/bin/env bash
# Boots an Android emulator (an AVD from Android Studio) and creates/boots an iOS simulator
# (needs Xcode), then runs the app on both so the PhonePe SDK payment flow can be tested.
#
# Prereqs: Flutter on PATH; Android Studio + an AVD for Android; Xcode for iOS.
# Usage:   tool/test-devices.sh [android|ios|both]   (default: both)
#   API_BASE_URL / MOBILE_API_KEY env vars are forwarded as --dart-define.
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET="${1:-both}"
SIM_NAME="PhonePe Test iPhone"
# If Xcode is not in /Applications, point at it: export DEVELOPER_DIR=/path/to/Xcode.app/Contents/Developer
DEFINES=()
[ -n "${API_BASE_URL:-}" ] && DEFINES+=("--dart-define=API_BASE_URL=$API_BASE_URL")
[ -n "${MOBILE_API_KEY:-}" ] && DEFINES+=("--dart-define=MOBILE_API_KEY=$MOBILE_API_KEY")

android() {
  local sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
  # Uses an AVD you created in Android Studio (Device Manager). Pick one with ANDROID_AVD=<name>.
  # (AVDs made with the command-line avdmanager were observed to hang on first boot with the newest emulator.)
  local avd="${ANDROID_AVD:-$("$sdk/emulator/emulator" -list-avds | head -1)}"
  [ -n "$avd" ] || { echo "No Android AVD found. Create one in Android Studio > Device Manager."; return 1; }
  echo "Booting Android emulator $avd ..."
  flutter emulators --launch "$avd"
  "$sdk/platform-tools/adb" wait-for-device
  until [ "$("$sdk/platform-tools/adb" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; do sleep 3; done
  flutter run -d emulator "${DEFINES[@]}"
}

ios() {
  xcrun simctl list devices | grep -q "$SIM_NAME" || {
    local rt
    rt="$(xcrun simctl list runtimes -j | python3 -c "import sys,json;r=[x for x in json.load(sys.stdin)['runtimes'] if x['isAvailable'] and 'iOS' in x['name']];print(r[-1]['identifier'])")"
    xcrun simctl create "$SIM_NAME" "${IOS_DEVICE:-iPhone 17}" "$rt"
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
