"""cuts the web fonts down to what the page needs: python tools/fonts.py FOLDER_WITH_TTFS"""
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
L=[*range(32,127),0xa0,0xb7,0xd7,0x2013,0x2018,0x2019,0x201c,0x201d]
for src,dst in(('Kalnia%5Bwdth,wght%5D','kalnia'),('Palanquin-Regular','palanquin'),('Palanquin-SemiBold','palanquin-semi')):
    f=TTFont(f'{sys.argv[1]}/{src}.ttf')
    if dst=='kalnia':
        from fontTools.varLib.instancer import instantiateVariableFont as I
        f=I(f,{'wdth':100,'wght':(100,500)})
    o=subset.Options();o.flavor='woff2';o.hinting=False
    s=subset.Subsetter(o);s.populate(unicodes=L);s.subset(f);subset.save_font(f,f'src/fonts/{dst}.woff2',o)
