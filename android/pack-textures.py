# python3 -I pack-textures.py <raw dir> <assets dir>: colours as good-quality WebP, relief maps without any loss
import sys,glob,os
from PIL import Image
raw,out=sys.argv[1:3];n=0
for p in sorted(glob.glob(raw+'/*.rgba')):
    k=os.path.basename(p)[:-5];s=512 if k[-1]=='c' else 256;im=Image.frombytes('RGBA',(s,s),open(p,'rb').read());f=f'{out}/{k}'
    im.save(f,'WEBP',**({'quality':90,'alpha_quality':100,'exact':True,'method':4} if k[-1]=='c' else {'lossless':True,'exact':True,'quality':80,'method':4}));n+=os.path.getsize(f)
print('packed',n)
