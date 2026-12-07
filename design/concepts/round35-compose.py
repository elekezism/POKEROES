# Lays out the round 35 hero concepts (round35-concepts.ts output) as one sheet, like round 30's.
# Usage: python design/concepts/round35-compose.py <frames.json> <out.png>
import json, sys
from PIL import Image, ImageDraw, ImageFont

frames = {f['name']: f for f in json.load(open(sys.argv[1]))}
def img(name, k):
    f = frames[name]
    im = Image.frombytes('RGBA', (f['w'], f['h']), bytes(f['data']))
    bb = im.getbbox(); im = im.crop(bb)
    return im.resize((im.width * k, im.height * k), Image.NEAREST)

F = 'C:/Windows/Fonts/'
def font(name, size):
    try: return ImageFont.truetype(F + name, size)
    except OSError: return ImageFont.load_default()
TITLE, NAME, SUB, BODY = font('georgiab.ttf', 30), font('georgiab.ttf', 28), font('segoeui.ttf', 17), font('segoeui.ttf', 14)

HEROES = [
    ('grim', 'Mother Grim', 'The Undertaker', '#b0a8c8', 'Black veil, gravedigger\'s shovel,\na lantern in the off hand', '"Every card gets buried."'),
    ('pell', 'Pell', 'The Tinker', '#ff9a40', 'Goggles, orange overalls,\na backpack of gears, a wrench', '"Everything has a use."'),
    ('odile', 'Odile', 'The Jeweller', '#4ac0b0', 'Loupe over one eye, a ruby in her bun,\ngem-studded gloves', '"Every card can shine."'),
    ('nyx', 'Nyx', 'The Rulethief', '#e04050', 'Hood and red domino mask,\na cloak hung with broken wax seals', '"Rules are for the House."'),
    ('sable', 'Sable', 'The Shuffler', '#6a98f0', 'Long coat lined with cards,\ncards flowing between the hands', '"Cut, shuffle, deal again."'),
]
PW, PH, PAD, TOP = 290, 560, 8, 64
W = PAD + len(HEROES) * (PW + PAD)
sheet = Image.new('RGBA', (W, TOP + PH + PAD), (14, 11, 18, 255))
d = ImageDraw.Draw(sheet)
d.text((24, 16), 'POKEROES - five new heroes, from the front (big) and from behind, as in a fight (small)', font=TITLE, fill='#ffd070')
for i, (hid, name, title, col, look, line) in enumerate(HEROES):
    x0 = PAD + i * (PW + PAD)
    d.rectangle([x0, TOP, x0 + PW, TOP + PH], fill=(16, 13, 22, 255), outline=(70, 60, 80, 255), width=2)
    front, back = img(f'{hid}-front', 6), img(f'{hid}-back', 3)
    fx = x0 + 24 + (170 - front.width) // 2; fy = TOP + 300 - front.height
    sheet.alpha_composite(front, (fx, fy))
    bx = x0 + PW - 20 - back.width; by = TOP + 300 - back.height
    sheet.alpha_composite(back, (bx, by))
    d.text((bx + back.width // 2, by - 8), 'back', font=BODY, fill='#8a8098', anchor='md')
    cx = x0 + PW // 2
    d.text((cx, TOP + 345), name, font=NAME, fill='#ffd070', anchor='mm')
    d.text((cx, TOP + 380), title, font=SUB, fill=col, anchor='mm')
    d.multiline_text((cx, TOP + 425), look, font=BODY, fill='#d8d0c4', anchor='mm', align='center', spacing=6)
    d.text((cx, TOP + 470), line, font=BODY, fill='#d8d0c4', anchor='mm')
now = img('knight-now', 3)
sheet.alpha_composite(now, (W - now.width - 20, 8))
sheet.save(sys.argv[2])
print(sys.argv[2], sheet.size)
