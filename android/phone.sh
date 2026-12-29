#!/bin/bash
# Starts a pretend phone on a GitHub runner, and waits until it's ready. phone.sh 35: with Android 15, 36: Android 16
set -uo pipefail; export ANDROID_AVD_HOME=$HOME/.android/avd ANDROID_EMULATOR_HOME=$HOME/.android; mkdir -p "$ANDROID_AVD_HOME"; I="system-images;android-${1:-36};google_apis;x86_64"; B=$ANDROID_HOME/cmdline-tools/latest/bin; ADB=$ANDROID_HOME/platform-tools/adb
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules > /dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm; sleep 1; ls -l /dev/kvm
yes 2> /dev/null | "$B/sdkmanager" emulator platform-tools "$I" > /dev/null; echo no | "$B/avdmanager" create avd -n p -k "$I" -d pixel_6 --force > /dev/null; ls "$ANDROID_AVD_HOME"; echo "$ANDROID_HOME/platform-tools" >> "$GITHUB_PATH"
nohup "$ANDROID_HOME/emulator/emulator" -avd p -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect -memory 3072 -cores 4 > emulator.log 2>&1 &
for i in $(seq 1 150); do [ "$(timeout 5 "$ADB" shell getprop sys.boot_completed 2> /dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done
if [ "$i" = 150 ]; then echo "It didn't start:"; tail -40 emulator.log; "$ADB" devices; exit 1; fi
sleep 8; "$ADB" shell settings put secure immersive_mode_confirmations confirmed; "$ADB" shell wm dismiss-keyguard; "$ADB" shell svc power stayon true; echo "ready after $((i * 2)) s"; "$ADB" shell dumpsys package com.google.android.webview | grep -m1 versionName || true
