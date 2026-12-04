# Replaces Capacitor's default splash images with the Çevrem logo on white, keeping each file's size.
import glob, sys
from PIL import Image
logo = Image.open('android-assets/logo-1024.png').convert('RGBA')
for f in glob.glob('android/app/src/main/res/drawable*/splash.png'):
    w, h = Image.open(f).size
    s = int(min(w, h) * 0.32)
    im = Image.new('RGB', (w, h), 'white')
    im.paste(logo.resize((s, s), Image.LANCZOS), ((w - s) // 2, (h - s) // 2), logo.resize((s, s), Image.LANCZOS))
    im.save(f)
    print('splash', f, w, h)
