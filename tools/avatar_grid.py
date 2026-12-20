#!/usr/bin/env python3
"""Turn an avatar picture into the PAL and PIX lines of widget/widget.js.

The widget reads your sheet through a connector, and a widget with a connector
can't download pictures. So it draws the avatar itself: 40 x 40 squares in
64 colors. This script makes those 2 lines from any square-ish picture.

    pip install pillow
    python3 tools/avatar_grid.py my-avatar.jpg

Paste its 2 lines over `const PAL = "";` and `const PIX = "";` in widget.js.
"""
import sys

from PIL import Image

N = 40          # squares a side
COLORS = 64     # one letter of ABC for each
ABC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/"


def grid(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    s = min(w, h)   # the middle square of the picture
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    im = im.resize((N, N), Image.Resampling.BOX)
    # octree keeps small bright parts (eyes, a logo's mark) that median cut loses
    q = im.quantize(colors=COLORS, method=Image.Quantize.FASTOCTREE, kmeans=3, dither=Image.Dither.NONE)
    pal = (q.getpalette() or [])[:COLORS * 3]
    pal += [0] * (COLORS * 3 - len(pal))
    pal_hex = "".join("%02X%02X%02X" % tuple(pal[i * 3:i * 3 + 3]) for i in range(COLORS))
    pix = "".join(ABC[i] for i in q.tobytes())
    assert len(pix) == N * N
    return pal_hex, pix


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 tools/avatar_grid.py <picture>")
    pal_hex, pix = grid(sys.argv[1])
    print('const PAL = "%s";' % pal_hex)
    print('const PIX = "%s";' % pix)
