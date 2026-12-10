# Tokyo Night

Always dark, in light mode too: a BB palette from the Tokyo Night colour
scheme. BB's light mode gets Tokyo Night Storm, its dark mode Tokyo Night. Requires BB
0.51 or later.

First install selects Tokyo Night. Colours work on their own. Install GenUI
Next (<https://github.com/hayes0724/bb-plugin-genui-next>) for a night photograph
of Shinjuku behind the chat, Inter and Fira Code, outlined tool chips and the
dots loader. Tokyo Night Plain uses the same
colours and keeps your current background and other GenUI Next settings. If
you switch from Tokyo Night to Tokyo Night Plain, the fonts and chat look
Tokyo Night set stay. Only the first install selects Tokyo Night; updating,
reloading or reinstalling it never changes your theme.

| Palette | Preset |
| --- | --- |
| `tokyo-night` | `presets/tokyo-night.json`: the Shinjuku still as the background, Inter for text, Fira Code for code and the terminal, outlined tool chips, the dots loader |
| `tokyo-night-plain` | None. GenUI Next carries the current look into your personal settings. |

## Colours

From the Tokyo Night colour scheme by Enkia
(<https://github.com/enkia/tokyo-night-vscode-theme>, MIT; see `NOTICE`).

| Variable | BB light (Storm) | BB dark (Night) | Contrast on canvas (Storm / Night) |
| --- | --- | --- | --- |
| `--canvas` | `#24283b` | `#1a1b26` | |
| `--ink` | `#c0caf5` | `#c0caf5` | 9.02 / 10.59 |
| `--muted-foreground` | `#b6c1eb` | `#b6c1eb` | 8.20 / 9.62 |
| `--readback-foreground` | `#aab4dc` | `#aab4dc` | 7.12 / 8.36 |
| `--subtle-foreground` | `#9fa8ce` | `#9fa8ce` | 6.22 / 7.30 |
| `--primary` | `#7aa2f7` | `#7aa2f7` | text `#1a1b26` on it: 6.79 |

Muted, readback and subtle text are brighter than the scheme's Markdown text
(`#9aa5ce`), between it and `--ink`: BB draws some of it dimmed (muted at 40%
opacity, subtle at 75%), and dimmed it stays at least as legible as under BB's
own dark palette (2.48:1 and 4.09:1 there; here 2.54 and 4.17 on Storm).

Status, diff and terminal colours are the scheme's too, the same in both
modes (contrast on Storm / Night):

| Variables | Colour | Contrast |
| --- | --- | --- |
| `--warning`, `--warning-text` | `#ff9e64` | 7.16 / 8.40 |
| `--destructive`, `--destructive-text`, `--diff-removed` | `#f7768e` | 5.51 / 6.46 |
| `--success`, `--success-foreground`, `--diff-added` | `#9ece6a` | 7.97 / 9.35 |
| `--attention` | `#e0af68` | 7.28 / 8.55 |
| `--pr-merged` | `#bb9af7` | 6.30 / 7.39 |
| `--timeline-accent` | `#7aa2f7` | 5.78 / 6.79 |
| `--destructive-foreground`, `--attention-foreground` | `#1a1b26` (on the fill) | 6.46, 8.55 |
| `--ansi-*`: black, red, green, yellow, blue, magenta, cyan, white (bright the same) | `#414868`, `#f7768e`, `#73daca`, `#e0af68`, `#7aa2f7`, `#bb9af7`, `#7dcfff`, `#c0caf5` | text on a coloured cell: `#1a1b26`, on a black one `#c0caf5` (5.53) |

Because it is always dark, BB's light mode also gets BB's dark recipe for
surfaces, borders and shadows, and `color-scheme: dark`, so scrollbars and
native controls are dark too.

Every text colour is over 4.5:1 on its canvas, and `tokyo.test.ts` keeps it
that way. The scheme's comment greys (`#565f89`, `#737aa2`) are under 4.5:1
on Night, so no text uses them.

## Background

The still frames the chat column. New thread shows it whole, and in a thread
it fills the margins around the reading column. The column itself is the
opaque Tokyo canvas (glass 0), so text in a thread reads exactly as it does
with no background. On New thread the photograph is darkened only where BB
puts text over it: around the composer at the top at desktop widths, and
under the Recent rows when the window is narrow (BB paints the Recent heading
and the narrow composer opaque). Text there stays over 4.5:1. The crossing,
the taxis and the truck stay lit.

The still is "Shijuku intersection #3" by Franck Michel, CC BY 2.0, cropped and darkened
(<https://flickr.com/photos/33634811@N07/54106241482>, licence
<https://creativecommons.org/licenses/by/2.0/>). The file stays under CC BY
2.0; it is not covered by this package's MIT licence.

`tools/derive-still.py` makes it from the original on Wikimedia Commons
(<https://commons.wikimedia.org/wiki/File:Shijuku_intersection_-3_(54106241482).jpg>,
5392×3595, SHA-256
`c2d184f179ea054e64fa9ec93ef84c060a207cf133e601b41900bd0f55e65d89`):

1. Crop the box (1618, 1472)–(5392, 3595) to 16:9, below the signage and
   posters at the top of the frame.
2. Resize to 3200×1800 (Lanczos).
3. In linear light, scale two feathered regions: the top centre (18–82% of
   the width, top 34%) to 3%, and for the narrow layout's Recent rows
   26–66% of the width, 56–84% of the height, to 5%, eased in log space so
   the fade starts gently. No blur.
4. Save as baseline JPEG, quality 85, 4:2:0, without metadata.

With Pillow 13.0.0 the output's SHA-256 is the one in the table below; the
script checks both hashes. A different crop is a change to `CROP_BOX` alone (any 16:9 box of
the source; the script refuses others), then this table's row.

## If it isn't selected

The first install selects Tokyo Night unless something gets there first: the
theme or its settings changed while it installed, it was turned off or
removed during the install, or selecting it failed. Then the current
selection is kept. Its section under Settings → Plugins says what happened,
and you can choose either palette in Settings → Appearance at any time.

## Checks

`npm install`, then `npx vitest run`: the GenUI Next template's author checks
(`template.test.ts`) and this theme's own (`tokyo.test.ts`: contrast, no
remote assets, each file's bytes and SHA-256 against the table below, the
still's size, format and credit).
`npx tsc` type-checks the package.

`contract/` and `shared/` are copied from GenUI Next; don't edit them.
`VENDORED.json` records their hashes, and the checks fail if they change.

## Assets

Every file under `assets/` is listed here with its licence and source. Fonts
are unmodified from the upstream release zips; the still is derived as above.

| File | What | Licence | Source |
| --- | --- | --- | --- |
| `assets/shinjuku-intersection.jpg` | The background still, 3200×1800 baseline JPEG; 1124477 bytes, SHA-256 `36eda3b0bc7d55b29e95766d7690e357b6c4cc251e0ca6a6eabaeb4d9b226065` | CC BY 2.0 (<https://creativecommons.org/licenses/by/2.0/>), "Shijuku intersection #3" by Franck Michel, cropped and darkened | <https://flickr.com/photos/33634811@N07/54106241482>, via <https://commons.wikimedia.org/wiki/File:Shijuku_intersection_-3_(54106241482).jpg>; `tools/derive-still.py` |
| `assets/fonts/InterVariable.woff2` | Inter variable, upright, weights 100–900; 352240 bytes, SHA-256 `693b77d4f32ee9b8bfc995589b5fad5e99adf2832738661f5402f9978429a8e3` | OFL-1.1 (`licenses/OFL-Inter.txt`) | Inter 4.1 release, `web/InterVariable.woff2` in <https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip> (zip SHA-256 `9883fdd4a49d4fb66bd8177ba6625ef9a64aa45899767dde3d36aa425756b11e`) |
| `assets/fonts/InterVariable-Italic.woff2` | Inter variable, italic, weights 100–900; 387976 bytes, SHA-256 `e564f652916db6c139570fefb9524a77c4d48f30c92928de9db19b6b5c7a262a` | OFL-1.1 (`licenses/OFL-Inter.txt`) | Inter 4.1 release, `web/InterVariable-Italic.woff2` in the same zip |
| `assets/fonts/FiraCode-VF.woff2` | Fira Code variable, weights 300–700; 113088 bytes, SHA-256 `408e876a202f15ea6ee307a70a65cf40ceb222c589a0b17e0a3a371db96dd49f` | OFL-1.1 (`licenses/OFL-FiraCode.txt`) | Fira Code 6.2 release, `woff2/FiraCode-VF.woff2` in <https://github.com/tonsky/FiraCode/releases/download/6.2/Fira_Code_v6.2.zip> (zip SHA-256 `0949915ba8eb24d89fd93d10a7ff623f42830d7c5ffc3ecbf960e4ecad3e3e79`) |

The fonts' licence texts are in `licenses/`: `licenses/OFL-Inter.txt` is
`LICENSE.txt` from the Inter 4.1 zip, and `licenses/OFL-FiraCode.txt` is
`LICENSE` at tag `6.2` of <https://github.com/tonsky/FiraCode>. Both are
OFL-1.1.
