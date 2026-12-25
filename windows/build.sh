#!/bin/bash
# windows/build.sh <work dir with electron.zip and rs/node_modules/resedit>   ->  MidnightMotel-setup.exe
set -e; H=$(cd "$(dirname "$0")" && pwd); W=$(realpath "$1"); A=$W/app
if [ ! -f $A/electron.exe ] && [ ! -f "$A/Midnight Motel.exe" ]; then mkdir -p $A; unzip -q $W/electron.zip -d $A; fi
[ -f $A/electron.exe ] && mv $A/electron.exe "$A/Midnight Motel.exe"
# only Persian and English texts of the shell are needed; its own demo page is not
find $A/locales -name '*.pak' ! -name 'en-US.pak' ! -name 'fa.pak' -delete; rm -f $A/resources/default_app.asar; mkdir -p $A/resources/app
python3 - "$H" "$W" <<'PY'
import sys
from PIL import Image
h=sys.argv[1];im=Image.open(h+'/../icon/icon-512.jpg').convert('RGBA');im.save(h+'/app/icon.ico',sizes=[(s,s) for s in (16,24,32,48,64,128,256)])
k=im.convert('RGB').resize((314,314),Image.LANCZOS);k.crop((75,0,239,314)).save(sys.argv[2]+'/side.bmp')
PY
cp $H/app/{main.js,package.json,icon.ico} $A/resources/app/; cp $H/../game/index.html $A/resources/app/
node $H/brand.mjs $W "$A/Midnight Motel.exe" $H/app/icon.ico
# list of the installed files for the uninstaller
( cd $A; find . -type f | sed 's|^\./||; s|/|\\|g; s|.*|Delete "$INSTDIR\\&"|'; find . -mindepth 1 -depth -type d | sed 's|^\./||; s|/|\\|g; s|.*|RMDir "$INSTDIR\\&"|' ) > $W/files.nsh
makensis -V2 -INPUTCHARSET UTF8 -DOUT=$H/../MidnightMotel-setup.exe -DICO=$H/app/icon.ico -DSRC=$A -DFILES=$W/files.nsh -DSIDE=$W/side.bmp -DKB=$(du -sk $A | cut -f1) $H/setup.nsi
ls -la $H/../MidnightMotel-setup.exe
