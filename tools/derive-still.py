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
3. Darken, in linear light, the SCRIMS: where BB's New thread draws text at
   desktop widths (top centre) and narrow ones (bottom centre). Each core is
   scaled by its floor and eases back to the photo over its feather with a
   smoothstep. Nothing is blurred.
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
OUTPUT_SHA256 = "38272f469fc6511bb0e26a72039768cd742f6210cff07eb8ec83fb823fd0a2b0"
CROP_BOX = (1618, 1472, 5392, 3595)  # left, top, right, bottom in the source
SIZE = (3200, 1800)
# Scrims: the core (left, top, right, bottom, as fractions of the output) is
# scaled in linear light by its floor, easing back to the photo over its
# feather (a fraction of the output's width or height).
SCRIMS = (
    # Behind the composer at desktop widths, top centre: full-strength text.
    (0.18, 0.00, 0.82, 0.34, 0.03, 0.08),
    # Behind the composer and the Recent list when narrow, bottom centre. BB
    # dims "Recent", so it needs a backdrop about as dark as the canvas. The
    # wider feather keeps its sides from reading as an edge on the road.
    (0.29, 0.56, 0.71, 1.00, 0.01, 0.14),
)
QUALITY = 85
LEVELS = 256            # the darkening factor is quantized for a lookup table


def smoothstep(t):
    t = min(max(t, 0.0), 1.0)
    return t * t * (3 - 2 * t)


def scale(fx, fy):
    """The linear-light scale at a point: 1 is the photo, a floor the core."""
    lowest = 1.0
    for left, top, right, bottom, floor, feather in SCRIMS:
        dx = max(left - fx, fx - right, 0.0)
        dy = max(top - fy, fy - bottom, 0.0)
        cover = (1.0 - smoothstep(dx / feather)) * (1.0 - smoothstep(dy / feather))
        lowest = min(lowest, 1.0 - (1.0 - floor) * cover)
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
            factor = scale((x + 0.5) / width, fy)
            if factor == 1.0:
                continue
            table = tables[round(factor * (LEVELS - 1))]
            i = row + x * 3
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
