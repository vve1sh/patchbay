#!/bin/bash
# Builds the Android app: the site/ folder in a small shell. Needs a JDK and the Android SDK (ANDROID_HOME), nothing else. GitHub does it: .github/workflows/android.yml
#   bash android/build.sh          patchbay-<version>.apk, for GitHub: updates itself
#   bash android/build.sh play     patchbay-<version>-play.aab and -play.apk, by Google Play's rules: no updating, no permissions. Needs BUNDLETOOL=bundletool.jar too
# KEY: a PKCS#8 key in PEM to sign with; without one it makes a throwaway key, which is fine for trying. CERT: the certificate with it (cert.pem is the public half of the real one).
# For trying out updates: AS=99.0 (another version), FEED=http://10.0.2.2:8123/ (another place to look), OUT=name.apk.
set -euo pipefail; cd "$(dirname "$0")"; KIND=${1:-github}; [ -d "src-$KIND" ] || { echo "github or play?"; exit 1; }
V=${AS:-$(grep -oP "VERSION = '\K[0-9.]+" ../site/js/ui/me.js)}; IFS=. read -r a b c _ <<< "$V"; CODE=$((a * 10000 + b * 100 + ${c:-0})); API=36
P=$ANDROID_HOME/platforms/android-$API/android.jar; T=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; OUT=$PWD/${OUT:-patchbay-$V.apk}
mkdir -p "$W"/{assets/site,gen,cls,res/drawable-nodpi,src}; cp -r ../site/. "$W/assets/site/"; rm -f "$W"/assets/site/{admin,door}.*; cp -r src/. "src-$KIND/." "$W/src/"; cp AndroidManifest.xml "$W/"; cp -r res/. "$W/res/"; cp ../site/icon-mask.png "$W/res/drawable-nodpi/mask.png"
if [ "$KIND" = play ]; then sed -i '/<uses-permission /d' "$W/AndroidManifest.xml"; fi
if [ -n "${FEED:-}" ]; then sed -i "s#https://api.github.com/repos/vve1sh/patchbay/releases?per_page=30#${FEED}releases.json#; s#https://github.com/vve1sh/patchbay/releases/download/#$FEED#" "$W/src/uk/semaj/patchbay/Update.java"; sed -i 's/usesCleartextTraffic="false"/usesCleartextTraffic="true"/' "$W/AndroidManifest.xml"; fi
"$T/aapt2" compile --dir "$W/res" -o "$W/res.zip"
link() { "$T/aapt2" link -I "$P" --manifest "$W/AndroidManifest.xml" -A "$W/assets" --min-sdk-version 26 --target-sdk-version $API --version-code "$CODE" --version-name "$V" "$@" "$W/res.zip"; }
link --java "$W/gen" -o "$W/a.apk"
javac -nowarn --release 11 -classpath "$P" -d "$W/cls" $(find "$W/src" "$W/gen" -name '*.java')
"$T/d8" --release --min-api 26 --lib "$P" --output "$W" $(find "$W/cls" -name '*.class')
(umask 077; if [ -n "${KEY:-}" ]; then printf '%s\n' "$KEY" > "$W/k.pem"; cp "${CERT:-cert.pem}" "$W/c.pem"; else openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj /CN=Test -keyout "$W/k.pem" -out "$W/c.pem" 2> /dev/null; fi; openssl pkcs8 -topk8 -nocrypt -outform DER -in "$W/k.pem" -out "$W/k.pk8")
if [ "$KIND" = play ]; then
  link --proto-format -o "$W/p.apk"; mkdir "$W/base"; (cd "$W/base" && unzip -q ../p.apk && mkdir manifest dex && mv AndroidManifest.xml manifest/ && cp ../classes.dex dex/ && zip -qr ../base.zip .)
  A=${OUT%.apk}-play.aab; rm -f "$A"; java -jar "$BUNDLETOOL" build-bundle --modules="$W/base.zip" --output="$A"; java -jar "$BUNDLETOOL" validate --bundle="$A" > /dev/null
  (umask 077; openssl pkcs12 -export -inkey "$W/k.pem" -in "$W/c.pem" -name k -passout pass:here-only -out "$W/k.p12"); jarsigner -keystore "$W/k.p12" -storepass here-only -sigalg SHA256withRSA -digestalg SHA-256 "$A" k > /dev/null
  java -jar "$BUNDLETOOL" build-apks --bundle="$A" --output="$W/all.apks" --mode=universal --ks="$W/k.p12" --ks-pass=pass:here-only --ks-key-alias=k; OUT=${OUT%.apk}-play.apk; unzip -qp "$W/all.apks" universal.apk > "$OUT"; ls -l "$A"
else
  (cd "$W" && zip -q a.apk classes.dex); "$T/zipalign" -f -P 16 4 "$W/a.apk" "$W/b.apk"; "$T/apksigner" sign --key "$W/k.pk8" --cert "$W/c.pem" --out "$OUT" "$W/b.apk"; rm -f "$OUT.idsig"
fi
"$T/apksigner" verify --print-certs "$OUT" | head -2; "$T/aapt2" dump badging "$OUT" | grep -E "^package|permission|^sdk|^target"; ls -l "$OUT"
