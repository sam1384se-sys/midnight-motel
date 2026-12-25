#!/bin/bash
# android/build.sh <work dir with j2v8 + fonts> [test] [--js]   ->  midnight-motel.apk
# rtc/webrtc.jar + rtc/jni: io.getstream:stream-webrtc-android:1.0.0 (Maven Central), classes passed through retrolambda 2.5.6 on Java 8 (bytecode 51, default methods)
# needs: aapt, javac, dalvik-exchange, zipalign, apksigner, node
set -e; H=$(cd "$(dirname "$0")" && pwd); W=$(realpath "$1"); T=$2; R=$W/rtc; B=$W/out; J=$W/aar/j; mkdir -p $B/assets $B/lib; unset JAVA_TOOL_OPTIONS
node $H/bundle.mjs $B/assets $3
[ "$3" = --js ] || { mkdir -p $W/texraw; node $H/bake-textures.cjs $W/texraw; python3 $H/pack-textures.py $W/texraw $B/assets; } # wall and floor textures, drawn once here
F=$W/font/x/package; cp $F/fonts/ttf/Vazirmatn-Regular.ttf $B/assets/regular.ttf; cp $F/fonts/ttf/Vazirmatn-Bold.ttf $B/assets/bold.ttf; cp $F/fonts/ttf/Vazirmatn-Black.ttf $B/assets/black.ttf; cp $F/OFL.txt $B/assets/font-license.txt; cp $H/licenses.txt $B/assets/licenses.txt
SDK=/usr/lib/android-sdk/platforms/android-23/android.jar; rm -rf $B/cls; mkdir -p $B/cls
javac -nowarn --release 8 -encoding UTF-8 -cp $SDK:$J/classes.jar:$R/webrtc.jar -d $B/cls $H/java/*.java 2>&1 | grep -v "^warning\|^Note\|warnings\?$" || true; [ -f $B/cls/ir/samanasekhi/midnightmotel/Main.class ]
dalvik-exchange --dex --min-sdk-version=21 --output=$B/classes.dex $B/cls $J/classes.jar $R/webrtc.jar
# SOFT=1 (test machine only): its old driver locks up when menus and game both use the graphics chip
sed "s/hardwareAccelerated=\"true\"/hardwareAccelerated=\"$([ "$SOFT" = 1 ] && echo false || echo true)\"/" $H/AndroidManifest.xml > $B/AndroidManifest.xml
rm -f $B/a.apk; aapt package -f -M $B/AndroidManifest.xml -S $H/res -A $B/assets -I $SDK --min-sdk-version 21 --target-sdk-version 34 $([ "$T" = test ] && echo --debug-mode) -F $B/a.apk
cd $B; aapt add a.apk classes.dex >/dev/null; for a in ${ABI:-armeabi-v7a arm64-v8a x86}; do aapt add a.apk lib/$a/libj2v8.so >/dev/null; if [ $a != x86 ] || [ "$T" = test ]; then cp $R/jni/$a/libjingle_peerconnection_so.so lib/$a/; aapt add a.apk lib/$a/libjingle_peerconnection_so.so >/dev/null; fi; done # the direct line
zipalign -f 4 a.apk b.apk; K=$H/release.jks; [ -f $K ] || keytool -genkeypair -keystore $K -storepass midnightmotel -keypass midnightmotel -alias game -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Saman Asekhi" 2>/dev/null
O=$([ "$T" = test ] && echo $B/test.apk || echo $H/../midnight-motel.apk); apksigner sign --ks $K --ks-pass pass:midnightmotel --min-sdk-version 21 --out $O b.apk; rm -f $O.idsig; ls -la $O
