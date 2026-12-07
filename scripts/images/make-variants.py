"""Phone-sized copies of catalogue and home images (Step 1, mobile speed, Dec 2026).

For every original .webp in the folders below, writes <name>-480.webp beside it (only when the
original is wider than 560 px) and records both widths in src/data/imageVariants.json, which
src/lib/responsiveImage.ts turns into srcset. Free and offline (Pillow). Re-run after adding photos:
    python3 scripts/images/make-variants.py
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / 'public'
FOLDERS = [
    'images/drafts-premium-20261122', 'images/branded-20261203/products', 'images/branded-20261204/products',
    'images/branded-20261204/oils', 'images/branded-20261204/murabba', 'images/branded-20261204/essentials',
    'images/generated', 'images/products',
]
SMALL = 480

def main():
    manifest = {}
    made = 0
    for folder in FOLDERS:
        for path in sorted((PUB / folder).glob('*.webp')):
            if path.stem.endswith(('-480', '-800')):
                continue
            with Image.open(path) as im:
                width, height = im.size
                if width <= SMALL + 80:
                    continue
                small = path.with_name(f'{path.stem}-{SMALL}.webp')
                if not small.exists() or small.stat().st_mtime < path.stat().st_mtime:
                    copy = im.convert('RGBA' if im.mode in ('RGBA', 'LA') else 'RGB')
                    copy = copy.resize((SMALL, round(height * SMALL / width)), Image.LANCZOS)
                    copy.save(small, 'WEBP', quality=78, method=6)
                    made += 1
            manifest['/' + str(path.relative_to(PUB)).replace('\\', '/')] = [SMALL, width]
    out = ROOT / 'src/data/imageVariants.json'
    out.write_text(json.dumps(dict(sorted(manifest.items())), indent=0) + '\n')
    print(f'{len(manifest)} images with a {SMALL}px copy ({made} written) -> {out.relative_to(ROOT)}')

if __name__ == '__main__':
    main()
