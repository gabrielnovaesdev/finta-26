# Pictures of the places, light enough to travel: gravar.py <renders> <game textures>
import sys, os, glob; from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + '/*_[012].png')):
    im = Image.open(f); n = os.path.basename(f)[:-4]
    if im.width < 1500: continue
    o = os.path.join(sys.argv[2], n + '.webp'); im.save(o, quality=80, alpha_quality=88, method=6); print(n, im.size, os.path.getsize(o) // 1024, 'KB')
