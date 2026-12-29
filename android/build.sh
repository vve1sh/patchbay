#!/bin/bash
# Builds the Android app: the site/ folder in a small shell. Needs a JDK and the Android SDK (ANDROID_HOME), nothing else. GitHub does it: .github/workflows/android.yml
# KEY: a PKCS#8 key in PEM to sign with; without one it makes a throwaway key, which is fine for trying. cert.pem is the public half of the real one.
set -euo pipefail; cd "$(dirname "$0")"
V=$(grep -oP "VERSION = '\K[0-9.]+" ../site/js/ui/me.js); IFS=. read -r a b c <<< "$V"; CODE=$((a * 10000 + b * 100 + ${c:-0})); API=35
P=$ANDROID_HOME/platforms/android-$API/android.jar; T=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; OUT=$PWD/patchbay-$V.apk
mkdir -p "$W"/{assets/site,gen,cls,res/drawable-nodpi}; cp -r ../site/. "$W/assets/site/"; rm -f "$W"/assets/site/{admin,door}.*; cp -r res/. "$W/res/"; cp ../site/icon-mask.png "$W/res/drawable-nodpi/mask.png"
"$T/aapt2" compile --dir "$W/res" -o "$W/res.zip"
"$T/aapt2" link -I "$P" --manifest AndroidManifest.xml -A "$W/assets" --java "$W/gen" --min-sdk-version 26 --target-sdk-version $API --version-code "$CODE" --version-name "$V" -o "$W/a.apk" "$W/res.zip"
javac -nowarn --release 11 -classpath "$P" -d "$W/cls" $(find src "$W/gen" -name '*.java')
"$T/d8" --release --min-api 26 --lib "$P" --output "$W" $(find "$W/cls" -name '*.class'); (cd "$W" && zip -q a.apk classes.dex)
"$T/zipalign" -f -P 16 4 "$W/a.apk" "$W/b.apk"
umask 077; if [ -n "${KEY:-}" ]; then openssl pkcs8 -topk8 -nocrypt -outform DER -in <(printf '%s\n' "$KEY") -out "$W/k.pk8"; cp cert.pem "$W/c.pem"
else openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj /CN=Test -keyout "$W/k.pem" -out "$W/c.pem" 2>/dev/null; openssl pkcs8 -topk8 -nocrypt -outform DER -in "$W/k.pem" -out "$W/k.pk8"; fi
umask 022; "$T/apksigner" sign --key "$W/k.pk8" --cert "$W/c.pem" --out "$OUT" "$W/b.apk"; rm -f "$OUT.idsig"; "$T/apksigner" verify --print-certs "$OUT" | head -2; "$T/aapt2" dump badging "$OUT" | grep -E "^package|permission|^sdk|^target" ; ls -l "$OUT"
