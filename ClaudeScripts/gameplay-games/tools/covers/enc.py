import io, json, os, sys, tempfile
from PIL import Image, ImageDraw

D = os.path.dirname(os.path.abspath(__file__))
PNG = os.environ.get('COVER_PNG', os.path.join(tempfile.gettempdir(), 'gameplay-covers'))
OUT = os.environ.get('COVER_OUT', os.path.join(os.path.dirname(os.path.dirname(D)), 'games'))
sys.path.insert(0, os.path.dirname(D))
from meta_rows import SLUG
cover = lambda i: os.path.join(OUT, SLUG.get(i, i), 'cover.webp')
games = json.load(open(os.path.join(D, 'games.json'), encoding='utf-8'))
ids = sys.argv[1:] or [g[0] for g in games]


def enc(im):
    for q in (90, 86, 82, 78, 74, 70, 64, 58):
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= 80000:
            return b.getvalue(), q
    return b.getvalue(), q


for i in ids:
    src = os.path.join(PNG, i + '.png')
    if not os.path.exists(src):
        print('missing', i)
        continue
    im = Image.open(src).convert('RGB')
    assert im.size == (960, 600), (i, im.size)
    data, q = enc(im)
    os.makedirs(os.path.dirname(cover(i)), exist_ok=True)
    open(cover(i), 'wb').write(data)
    print(i, len(data) // 1024, 'KB q', q)

cols, tw, th = 6, 320, 200
have = [g for g in games if (len(sys.argv) < 2 or g[0] in ids) and os.path.exists(cover(g[0]))]
rows = (len(have) + cols - 1) // cols
sheet = Image.new('RGB', (cols * tw, rows * (th + 18)), (20, 20, 24))
dr = ImageDraw.Draw(sheet)
for n, g in enumerate(have):
    x, y = n % cols * tw, n // cols * (th + 18)
    sheet.paste(Image.open(cover(g[0])).convert('RGB').resize((tw, th), Image.LANCZOS), (x, y))
    dr.text((x + 4, y + th + 3), g[0], fill=(200, 200, 200))
sheet.save(os.environ.get('COVER_SHEET', os.path.join(PNG, 'contact_sheet.jpg')), quality=82)
