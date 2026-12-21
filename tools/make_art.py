"""Generates every Mxdify logo asset from one design.

Writes: assets/logo-1024.png, assets/logo.svg, installer/windows/mxdify.ico,
extension/icons/{16,48,128}.png

The mark ("Wave M"): one rounded stroke that is both an M and a sound wave, glowing mint to blue to
violet on a near-black tile. Small sizes use a thicker stroke and drop the glow so it stays legible.
"""
import io, os, random
import cairosvg
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
MINT, BLUE, LAV = (77, 255, 195), (56, 182, 255), (180, 140, 255)
FONT_BLACK = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
FONT_SEMI = '/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf'

WAVE_M = 'M16 66 L16 40 Q16 30 24 36 L50 58 L76 36 Q84 30 84 40 L84 66'


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sparkle(d, cx, cy, r, fill):
    k = r * 0.22
    pts = [(cx, cy - r), (cx + k, cy - k), (cx + r, cy), (cx + k, cy + k), (cx, cy + r), (cx - k, cy + k), (cx - r, cy), (cx - k, cy - k)]
    d.polygon(pts, fill=fill)


def svg(small=False):
    """The logo as SVG. small=True: thicker stroke, no glow (for 32 px and below)."""
    sw = 13 if small else 10
    glow = '' if small else f'<path d="{WAVE_M}" fill="none" stroke="url(#mxl-st)" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" filter="url(#mxl-gl)" opacity=".55"/>'
    edge = '' if small else '<rect x=".75" y=".75" width="98.5" height="98.5" rx="22.8" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="1.5"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>'
            f'<linearGradient id="mxl-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1830"/><stop offset="1" stop-color="#0b0a12"/></linearGradient>'
            f'<linearGradient id="mxl-st" x1="16" y1="0" x2="84" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#4dffc3"/><stop offset=".5" stop-color="#38b6ff"/><stop offset="1" stop-color="#b48cff"/></linearGradient>'
            f'<filter id="mxl-gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs>'
            f'<rect width="100" height="100" rx="23.5" fill="url(#mxl-bg)"/>{edge}{glow}'
            f'<path d="{WAVE_M}" fill="none" stroke="url(#mxl-st)" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/></svg>\n')


def logo(size):
    """The app tile as a PIL image, rendered from the SVG (oversampled, then scaled down)."""
    S = max(size * 4, 256)
    png = cairosvg.svg2png(bytestring=svg(small=size <= 32).encode(), output_width=S, output_height=S)
    return Image.open(io.BytesIO(png)).convert('RGBA').resize((size, size), Image.LANCZOS)


def wizard():
    W, H, k = 164, 314, 3
    S = (W * k, H * k)
    img = Image.new('RGB', S)
    d = ImageDraw.Draw(img)
    top, bot = (24, 20, 44), (9, 8, 16)
    for y in range(S[1]):
        d.line([(0, y), (S[0], y)], fill=lerp(top, bot, y / S[1]))
    glow = Image.new('L', S, 0)
    ImageDraw.Draw(glow).ellipse([-S[0] * 0.3, S[1] * 0.02, S[0] * 1.3, S[1] * 0.62], fill=120)
    glow = glow.filter(ImageFilter.GaussianBlur(S[0] * 0.22))
    img = Image.composite(Image.new('RGB', S, (40, 90, 140)), img, glow)
    d = ImageDraw.Draw(img)
    rnd = random.Random(7)
    for _ in range(46):
        x, y = rnd.uniform(0, S[0]), rnd.uniform(0, S[1])
        r = rnd.choice([1.2, 1.6, 2.2, 3.0]) * k / 2
        a = rnd.randint(70, 200)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(a, a, min(255, a + 30)))
    for (x, y, r) in [(0.18, 0.08, 7), (0.86, 0.22, 5), (0.12, 0.62, 4), (0.9, 0.78, 6)]:
        sparkle(d, x * S[0], y * S[1], r * k, (210, 255, 240))
    # logo with a soft shadow
    L = 88 * k
    lg = logo(L)
    lx, ly = (S[0] - L) // 2, int(54 * k)
    sh = Image.new('L', S, 0)
    ImageDraw.Draw(sh).rounded_rectangle([lx, ly + 10 * k, lx + L, ly + L + 10 * k], radius=L * 0.235, fill=150)
    sh = sh.filter(ImageFilter.GaussianBlur(12 * k))
    img = Image.composite(Image.new('RGB', S, (2, 2, 8)), img, sh)
    img.paste(lg, (lx, ly), lg)
    d = ImageDraw.Draw(img)
    f1, f2 = ImageFont.truetype(FONT_BLACK, 31 * k), ImageFont.truetype(FONT_SEMI, 12 * k)
    d.text((S[0] / 2, ly + L + 34 * k), 'Mxdify', font=f1, fill=(255, 255, 255), anchor='mm')
    d.text((S[0] / 2, ly + L + 60 * k), 'FOR SPOTIFY', font=f2, fill=(150, 235, 215), anchor='mm', spacing=0)
    # equalizer accent near the bottom
    bw, bg_, base = 5 * k, 4 * k, S[1] - 34 * k
    hs = [10, 18, 28, 16, 24, 12, 20, 9]
    x0 = S[0] / 2 - (len(hs) * bw + (len(hs) - 1) * bg_) / 2
    for i, hh in enumerate(hs):
        t = i / (len(hs) - 1)
        d.rounded_rectangle([x0 + i * (bw + bg_), base - hh * k, x0 + i * (bw + bg_) + bw, base], radius=bw / 2, fill=lerp(MINT, BLUE, t * 2) if t < 0.5 else lerp(BLUE, LAV, t * 2 - 1))
    return img.resize((W, H), Image.LANCZOS)


def header():
    W, H, k = 150, 57, 4
    S = (W * k, H * k)
    img = Image.new('RGB', S, (255, 255, 255))
    L = 36 * k
    lg = logo(L)
    lx, ly = S[0] - L - 10 * k, (S[1] - L) // 2
    img.paste(lg, (lx, ly), lg)
    d = ImageDraw.Draw(img)
    d.text((lx - 8 * k, S[1] / 2), 'Mxdify', font=ImageFont.truetype(FONT_BLACK, 19 * k), fill=(18, 16, 30), anchor='rm')
    return img.resize((W, H), Image.LANCZOS)


def main():
    os.makedirs(P('assets'), exist_ok=True)
    big = logo(1024)
    big.save(P('assets', 'logo-1024.png'))
    open(P('assets', 'logo.svg'), 'w').write(svg())
    sizes = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]
    imgs = [logo(s) for s in sizes]
    imgs[-1].save(P('installer', 'windows', 'mxdify.ico'), format='ICO', sizes=[(s, s) for s in sizes], append_images=imgs[:-1])
    for s in (16, 48, 128):
        logo(s).save(P('extension', 'icons', f'{s}.png'))
    print('art written')


if __name__ == '__main__':
    main()
