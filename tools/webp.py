"""PNG_FOLDER -> src/pics/*.webp (needs Pillow): python tools/webp.py PNG_FOLDER"""
import sys,os
from PIL import Image
for f in sorted(os.listdir(sys.argv[1])):o='src/pics/'+f[:-3]+'webp';Image.open(f'{sys.argv[1]}/{f}').convert('RGB').save(o,quality=80,method=6);print(o,os.path.getsize(o)//1024,'KB')
