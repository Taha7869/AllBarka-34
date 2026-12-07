"""Cut product bowls/boxes out of the owner-approved photos for the award redesign.

Free and offline: rembg (isnet-general-use). Output: public/images/award/plates/<id>.webp (alpha).
Run: python3 scripts/award/make-plates.py [id ...]
"""
import sys
from pathlib import Path
from PIL import Image
from rembg import remove, new_session

ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / 'public'
OUT = PUB / 'images/award/plates'
B3 = 'images/branded-20261203/products/'
B4 = 'images/branded-20261204/products/'
SET3 = (0.06, 0.48, 0.96, 0.98)   # bowl region in the 3 Dec pack shots
SET4 = (0.20, 0.49, 0.99, 0.98)   # bowl region in the 4 Dec pack shots
FULL = (0.0, 0.0, 1.0, 1.0)

JOBS = {
    'pista': (B3 + 'pista-roasted.webp', SET3),
    'kaju': (B3 + 'kaju-cashews.webp', SET3),
    'badam': (B3 + 'badam-almonds.webp', SET3),
    'akhroot': (B3 + 'akhroot-walnuts.webp', SET3),
    'alubukhara': (B3 + 'aloo-bukhara.webp', SET3),
    'golden-raisins': (B3 + 'kishmish-raisins.webp', SET3),
    'ajwa-dates': (B3 + 'dates-ajwa.webp', SET3),
    'pine-nuts': (B3 + 'chilgoza-pine-nuts.webp', SET3),
    'chanay': (B3 + 'channe-roasted.webp', SET3),
    # org-saffron: isnet cuts the low-contrast bowl rim badly; the committed file is the u2net cut (threads + brass spoon).
    'org-saffron': (B3 + 'saffron-jar.webp', (0.44, 0.555, 0.99, 0.92)),
    'org-ghee': (B3 + 'desi-ghee-jar.webp', FULL),
    'kishmish': (B4 + 'kishmish-green.webp', SET4),
    'pumpkin_seeds': (B4 + 'seeds-pumpkin-raw.webp', SET4),
    'afghan-figs': (B4 + 'dried-figs-pure.webp', SET4),
    'medjool-dates': (B4 + 'dates-medjool.webp', SET4),
    'khubani': (B4 + 'khubani-apricots.webp', SET4),
    'chia_seeds': (B4 + 'seeds-chia.webp', SET4),
    'green-cardamom': (B4 + 'elaichi-cardamom.webp', SET4),
    'org-honey': ('images/branded-20261204/essentials/honey-wild-forest.webp', FULL),
    'bundle-silver-hamper': ('images/products/bundle-silver-hamper-1.webp', FULL),
    'bundle-gold-hamper': ('images/products/bundle-gold-hamper-1.webp', FULL),
    'bundle-platinum-hamper': ('images/products/bundle-platinum-hamper-1.webp', FULL),
    'bundle-ramadan-ready': ('images/products/bundle-ramadan-ready-1.webp', FULL),
    'bundle-royal-feast': ('images/products/bundle-royal-feast-1.webp', FULL),
    'bid-box-luxury-tin': ('images/products/bid-box-luxury-tin-1.webp', FULL),
    'bid-box-card-nikkah': ('images/products/bid-box-card-nikkah-1.webp', FULL),
    'bid-box-acrylic-royal': ('images/products/bid-box-acrylic-royal-1.webp', FULL),
}


def cut(session, pid, src, box):
    im = Image.open(PUB / src).convert('RGB')
    w, h = im.size
    crop = im.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])))
    rgba = remove(crop, session=session, post_process_mask=True)
    bbox = rgba.getchannel('A').point(lambda a: 255 if a > 24 else 0).getbbox()
    if bbox:
        pad = 6
        rgba = rgba.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(rgba.width, bbox[2] + pad), min(rgba.height, bbox[3] + pad)))
    rgba.thumbnail((820, 820), Image.LANCZOS)
    dest = OUT / f'{pid}.webp'
    rgba.save(dest, 'WEBP', quality=84, method=6)
    return dest, rgba.size


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ids = sys.argv[1:] or list(JOBS)
    session = new_session('isnet-general-use')
    for pid in ids:
        src, box = JOBS[pid]
        dest, size = cut(session, pid, src, box)
        print(f'{pid:24s} {size[0]}x{size[1]} {dest.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
