"""Derive assets/shinjuku-intersection.jpg from Franck Michel's photograph.

"Shijuku intersection #3" by Franck Michel
(https://flickr.com/photos/33634811@N07/54106241482), CC BY 2.0
(https://creativecommons.org/licenses/by/2.0/). The source is the original,
5392x3595, from
https://commons.wikimedia.org/wiki/File:Shijuku_intersection_-3_(54106241482).jpg
The script refuses any other input (SOURCE_SHA256). Needs Pillow.

Usage: python3 tools/derive-still.py SOURCE.jpg assets/shinjuku-intersection.jpg

Steps:

1. Crop the box below to 16:9. It starts under the Evangelion poster and keeps
   the street, the crosswalk, the overbridge and the lit trees.
2. Resize to 3200x1800 with Lanczos.
3. Darken, in linear light, where BB's New thread draws text. TOP is the
   desktop composer (top centre), eased linearly to TOP_FLOOR. LOWER are the
   narrow layout's Recent heading, its list and its composer (bottom centre),
   each eased in log space to its floor, so the fade starts gently and keeps
   the crossing, the taxis and the truck lit. Cores ease back to the photo
   over their feather with a smoothstep. Nothing is blurred.
4. Save as baseline JPEG, quality 85, 4:2:0, with no metadata.

The pixels before encoding are fully determined by the steps; the JPEG
bytes also depend on the encoder. OUTPUT_SHA256 was made with Pillow 13.0.0
(libjpeg-turbo 3.2.0), and the script says whether the output matches it.
"""
import hashlib
import sys

from PIL import Image, features
import PIL

SOURCE_SHA256 = "c2d184f179ea054e64fa9ec93ef84c060a207cf133e601b41900bd0f55e65d89"
OUTPUT_SHA256 = "2870a83003c2f5d89df70a31f802971ea80852f7ba8f049c9a7c67adb256d467"
CROP_BOX = (1618, 1472, 5392, 3595)  # left, top, right, bottom in the source
SIZE = (3200, 1800)
# The top scrim: its core (left, top, right, bottom, as fractions of the
# output) is scaled in linear light by TOP_FLOOR, easing back to the photo over
# its feather. The overbridge gives its lower edge.
TOP = (0.18, 0.00, 0.82, 0.34)
TOP_FLOOR = 0.03
TOP_FEATHER = 0.08
# The lower zones, for the narrow layout's text, each with its own core
# (left, top, right, bottom), floor and feather. Their scale eases from 1 to
# the floor in log space (floor ** cover), so the fade starts gently, and each
# core covers only where text sits, so the crossing, the taxis and the truck
# stay outside.
LOWER = (
    # The "Recent" heading. BB dims it, so its floor is darkest.
    (0.25, 0.52, 0.42, 1.00, 0.010, 0.12),
    # The Recent list's rows, out to where phone widths end them.
    (0.25, 0.58, 0.57, 1.00, 0.030, 0.12),
    # The composer and the chips under it.
    (0.25, 0.76, 0.75, 1.00, 0.030, 0.12),
)
QUALITY = 85
LEVELS = 256            # the darkening factor is quantized for a lookup table


def smoothstep(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def cover(zone, fx, fy, feather):
    left, top, right, bottom = zone
    dx = max(left - fx, fx - right, 0.0)
    dy = max(top - fy, fy - bottom, 0.0)
    return (1.0 - smoothstep(dx / feather)) * (1.0 - smoothstep(dy / feather))


def top_scale(fx, fy):
    """The top scrim's linear-light scale: 1 is the photo, TOP_FLOOR its core."""
    return 1.0 - (1.0 - TOP_FLOOR) * cover(TOP, fx, fy, TOP_FEATHER)


def lower_scale(fx, fy):
    """The lower zones' linear-light scale at a point: 1 is the photo."""
    lowest = 1.0
    for left, top, right, bottom, floor, feather in LOWER:
        c = cover((left, top, right, bottom), fx, fy, feather)
        if c > 0.0:
            lowest = min(lowest, floor ** c)
    return lowest


def to_linear(v):
    c = v / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def to_srgb(c):
    c = min(max(c, 0.0), 1.0)
    s = c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return round(s * 255)


def main(src, out):
    data = open(src, "rb").read()
    digest = hashlib.sha256(data).hexdigest()
    if digest != SOURCE_SHA256:
        sys.exit(f"unexpected source: SHA-256 {digest}")
    Image.MAX_IMAGE_PIXELS = 60_000_000
    image = Image.open(src).convert("RGB").crop(CROP_BOX).resize(SIZE, Image.LANCZOS)

    linear = [to_linear(v) for v in range(256)]
    tables = []
    for q in range(LEVELS):
        factor = q / (LEVELS - 1)
        tables.append(bytes(to_srgb(linear[v] * factor) for v in range(256)))

    width, height = SIZE
    pixels = bytearray(image.tobytes())
    for y in range(height):
        fy = (y + 0.5) / height
        row = y * width * 3
        for x in range(width):
            fx = (x + 0.5) / width
            i = row + x * 3
            factor = min(top_scale(fx, fy), lower_scale(fx, fy))
            if factor >= 1.0:
                continue
            table = tables[int(factor * (LEVELS - 1))]
            pixels[i] = table[pixels[i]]
            pixels[i + 1] = table[pixels[i + 1]]
            pixels[i + 2] = table[pixels[i + 2]]
    result = Image.frombytes("RGB", SIZE, bytes(pixels))
    result.save(out, "JPEG", quality=QUALITY, subsampling="4:2:0",
                progressive=False, optimize=False)

    output = open(out, "rb").read()
    made = hashlib.sha256(output).hexdigest()
    print(f"Pillow {PIL.__version__}, libjpeg {features.version('jpg')}")
    print(f"input  {digest}")
    print(f"output {made} {len(output)} bytes {SIZE[0]}x{SIZE[1]}")
    if made != OUTPUT_SHA256:
        print(f"differs from the recorded {OUTPUT_SHA256} (another encoder version?)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
