// Tokyo Night's own checks, beside the template's author checks: every text
// colour stays legible on its canvas in both BB modes of both palettes, no
// preset loads anything remotely, and every listed asset is the file the
// README's table describes (bytes and SHA-256).
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFileSync(join(here, rel));
const manifest = JSON.parse(read("package.json").toString("utf8"));
const readme = read("README.md").toString("utf8");
const presetFiles = readdirSync(join(here, "presets")).filter((name) => name.endsWith(".json"));

/** The custom properties of each block (`:root, .light` and `.dark`) of a palette's CSS. */
export function blocks(css: string): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const vars = new Map<string, string>();
    for (const [, name, value] of body!.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars.set(name!, value!.trim());
    out.set(selector!.replace(/\s+/g, " ").trim(), vars);
  }
  return out;
}

const channel = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** WCAG 2 contrast ratio of two `#rrggbb` colours. */
export function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    if (!match) throw new Error(`${hex} is not a #rrggbb colour`);
    const [r, g, bl] = match.slice(1).map((part) => channel(parseInt(part, 16) / 255));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light! + 0.05) / (dark! + 0.05);
}

/** Every `url` key anywhere in a JSON value. */
function urls(value: unknown, path = "$"): string[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => urls(item, `${path}[${index}]`));
  if (value && typeof value === "object")
    return Object.entries(value).flatMap(([key, item]) => [...(key === "url" ? [`${path}.${key}`] : []), ...urls(item, `${path}.${key}`)]);
  return [];
}

/** README asset rows that record a size and digest: file → { bytes, sha256 }. */
export function digestRows(text: string): Map<string, { bytes: number; sha256: string }> {
  const rows = new Map<string, { bytes: number; sha256: string }>();
  for (const line of text.split("\n")) {
    const match = /^\| `(assets\/[^`]+)` \| [^|]*?(\d+) bytes, SHA-256 `([0-9a-f]{64})`[^|]*\|/.exec(line);
    if (match) rows.set(match[1]!, { bytes: Number(match[2]), sha256: match[3]! });
  }
  return rows;
}

const TEXT_ROLES = ["--ink", "--muted-foreground", "--subtle-foreground", "--readback-foreground"] as const;
/** BB's status and diff colours drawn as text: a Tokyo colour in each block, legible on its canvas. */
const STATUS_TEXT = ["--warning-text", "--destructive-text", "--success-foreground", "--diff-added", "--diff-removed", "--pr-merged"] as const;
/** BB's status fills (icons, dots, badges): a Tokyo colour, at least 3:1 on the canvas. */
const STATUS_FILLS = ["--warning", "--destructive", "--success", "--attention", "--timeline-accent"] as const;
/** Text on a status fill: [foreground, fill]. */
const ON_FILLS = [["--destructive-foreground", "--destructive"], ["--attention-foreground", "--attention"]] as const;
/** The terminal's colours held legible as text on the canvas (not black, 0 and 8). */
const ANSI_TEXT = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15] as const;
/**
 * BB's tokens whose light value assumes a light canvas (its mixes of ink into canvas, its
 * shadows): the light block sets each, so BB's light recipe never reaches the dark palette.
 */
const SURFACES = ["--accent", "--secondary", "--muted", "--border", "--border-hairline", "--border-seam", "--input", "--sidebar", "--sidebar-accent", "--sidebar-border", "--sidebar-search-match", "--state-hover", "--state-active", "--pill-surface", "--pill-surface-selected", "--pill-surface-selected-border", "--pill-shadow", "--shadow-color", "--shadow-opacity", "--shadow-2xs", "--shadow-xs", "--shadow-sm", "--shadow", "--shadow-md", "--shadow-lg", "--shadow-xl", "--shadow-2xl", "--shadow-lift", "--surface-selected", "--surface-attention", "--surface-destructive", "--surface-destructive-border"] as const;

/**
 * Text BB dims, as the live look check found it, and the same text's ratio under BB's own dark
 * palette (oklch(78% 0 0) muted, oklch(68% 0 0) subtle on oklch(19.5% 0 0)): a dimmed role holds
 * at least that (parity), since no palette brings dimmed text to 4.5:1.
 */
const DIMMED = [
  { role: "--muted-foreground", alpha: 0.4, bb: 2.48, where: "Provisioned thread" },
  { role: "--subtle-foreground", alpha: 0.75, bb: 4.09, where: "Recent" },
] as const;

/** `#rrggbb` at `alpha` over `under`, as `#rrggbb`. */
function over(hex: string, alpha: number, under: string): string {
  const rgb = (h: string) => [1, 3, 5].map((at) => parseInt(h.slice(at, at + 2), 16));
  const [top, bottom] = [rgb(hex), rgb(under)];
  return `#${top.map((value, c) => Math.round(alpha * value + (1 - alpha) * bottom[c]!).toString(16).padStart(2, "0")).join("")}`;
}

/** Each block's `color-scheme` (a plain property, not a custom one). */
function colorSchemes(css: string): Map<string, string | null> {
  const out = new Map<string, string | null>();
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector, body] of text.matchAll(/([^{}]+)\{([^}]*)\}/g)) out.set(selector!.replace(/\s+/g, " ").trim(), /(?:^|[;\s])color-scheme\s*:\s*([^;]+);/.exec(body!)?.[1]!.trim() ?? null);
  return out;
}

describe("Tokyo Night palettes", () => {
  for (const theme of manifest.bb.themes as { id: string; css: string }[]) {
    const css = read(theme.css).toString("utf8");
    const found = blocks(css);

    it(`${theme.id} has a Storm block for BB light and a Night block for BB dark`, () => {
      expect([...found.keys()]).toEqual([":root, .light", ".dark"]);
      expect(found.get(":root, .light")!.get("--canvas")).toBe("#24283b");
      expect(found.get(".dark")!.get("--canvas")).toBe("#1a1b26");
    });

    for (const [selector, vars] of found) {
      it(`${theme.id} ${selector}: every text colour is explicit and over 4.5:1 on the canvas`, () => {
        const canvas = vars.get("--canvas")!;
        for (const role of TEXT_ROLES) {
          const value = vars.get(role);
          expect(value, `${role} is set in the block`).toMatch(/^#[0-9a-f]{6}$/i);
          expect(contrast(value!, canvas), `${role} ${value} on ${canvas}`).toBeGreaterThanOrEqual(4.5);
        }
        expect(contrast(vars.get("--ink")!, canvas), "ink is not glaring").toBeLessThan(12);
        expect(contrast(vars.get("--primary-foreground")!, vars.get("--primary")!), "text on primary").toBeGreaterThanOrEqual(4.5);
      });

      it(`${theme.id} ${selector}: status, diff and terminal colours are Tokyo's, legible on the canvas`, () => {
        const canvas = vars.get("--canvas")!;
        const hex = (name: string) => {
          const value = vars.get(name);
          expect(value, `${name} is set in the block`).toMatch(/^#[0-9a-f]{6}$/i);
          return value!;
        };
        for (const role of STATUS_TEXT) expect(contrast(hex(role), canvas), `${role} on ${canvas}`).toBeGreaterThanOrEqual(4.5);
        for (const role of STATUS_FILLS) expect(contrast(hex(role), canvas), `${role} on ${canvas}`).toBeGreaterThanOrEqual(3);
        for (const [foreground, fill] of ON_FILLS) expect(contrast(hex(foreground), hex(fill)), `${foreground} on ${fill}`).toBeGreaterThanOrEqual(4.5);
        // A colour as text on the canvas: all but black (0, 8), which a program asks for knowingly.
        for (const n of ANSI_TEXT) expect(contrast(hex(`--ansi-${n}`), canvas), `--ansi-${n} on ${canvas}`).toBeGreaterThanOrEqual(4.5);
        // A colour as a cell's background: BB draws that cell's text in --ansi-bg-fg-N, black included.
        for (let n = 0; n < 16; n++) expect(contrast(hex(`--ansi-bg-fg-${n}`), hex(`--ansi-${n}`)), `--ansi-bg-fg-${n} on --ansi-${n}`).toBeGreaterThanOrEqual(4.5);
      });

      it(`${theme.id} ${selector}: text BB dims is as legible as under BB's own dark palette`, () => {
        const canvas = vars.get("--canvas")!;
        for (const { role, alpha, bb, where } of DIMMED) {
          const ratio = contrast(over(vars.get(role)!, alpha, canvas), canvas);
          expect(Math.round(ratio * 100) / 100, `${role} at ${alpha} (${where}) on ${canvas}`).toBeGreaterThanOrEqual(bb);
        }
      });

      it(`${theme.id} ${selector}: native controls and scrollbars are dark (color-scheme)`, () => {
        expect(colorSchemes(css).get(selector)).toBe("dark");
      });

      it(`${theme.id} ${selector}: quieter roles stay quieter than ink`, () => {
        const canvas = vars.get("--canvas")!;
        const ratio = (role: string) => contrast(vars.get(role)!, canvas);
        expect(ratio("--ink")).toBeGreaterThan(ratio("--muted-foreground"));
        expect(ratio("--muted-foreground")).toBeGreaterThan(ratio("--readback-foreground"));
        expect(ratio("--readback-foreground")).toBeGreaterThan(ratio("--subtle-foreground"));
      });
    }
  }

  for (const theme of manifest.bb.themes as { id: string; css: string }[]) {
    it(`${theme.id}: BB light gets BB's dark surfaces and shadows, not its light recipe`, () => {
      const light = blocks(read(theme.css).toString("utf8")).get(":root, .light")!;
      expect(SURFACES.filter((name) => !light.has(name)), "surface tokens the light block leaves to BB").toEqual([]);
    });
  }

  it("Tokyo Night Plain has exactly Tokyo Night's colours", () => {
    const [night, plain] = ["tokyo-night", "tokyo-night-plain"].map((id) => {
      const theme = (manifest.bb.themes as { id: string; css: string }[]).find((entry) => entry.id === id)!;
      return blocks(read(theme.css).toString("utf8"));
    });
    expect(plain).toEqual(night);
  });
});

describe("Tokyo Night preset and assets", () => {
  it("first install selects a palette that has a preset", () => {
    expect(manifest.genuiNext.firstInstall).toBe("tokyo-night");
    expect(presetFiles).toContain(`${manifest.genuiNext.firstInstall}.json`);
  });

  for (const name of presetFiles) {
    it(`presets/${name} loads nothing by URL`, () => {
      expect(urls(JSON.parse(read(join("presets", name)).toString("utf8")))).toEqual([]);
    });
  }

  it("lists a size and SHA-256 for every font file", () => {
    const rows = digestRows(readme);
    const fonts = presetFiles.flatMap((name) => {
      const preset = JSON.parse(read(join("presets", name)).toString("utf8"));
      return ((preset.fonts ?? []) as { files?: { file?: string }[] }[]).flatMap((family) => (family.files ?? []).map((entry) => entry.file!.replace(/^\.\//, "")));
    });
    expect(fonts.length).toBeGreaterThan(0);
    for (const font of fonts) expect(rows.has(font), `${font} has a digest row`).toBe(true);
  });

  it("ships only images, video and fonts under assets/, as the catalog validator requires; the fonts' licence texts are in licenses/", () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(here, dir), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)]));
    expect(walk("assets").filter((file) => !/\.(?:svg|png|jpe?g|webp|webm|mp4|woff2?|ttf|otf)$/.test(file))).toEqual([]);
    for (const text of ["licenses/OFL-Inter.txt", "licenses/OFL-FiraCode.txt"]) {
      expect(read(text).toString("utf8"), text).toContain("SIL OPEN FONT LICENSE Version 1.1");
      expect(readme, `the README names ${text}`).toContain(`\`${text}\``);
      expect(read("NOTICE").toString("utf8"), `NOTICE names ${text}`).toContain(text);
    }
  });

  for (const [file, row] of digestRows(readme)) {
    it(`${file} is the file the README describes`, () => {
      const bytes = read(file);
      expect(bytes.length).toBe(row.bytes);
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(row.sha256);
      if (file.endsWith(".woff2")) expect(bytes.subarray(0, 4).toString("latin1")).toBe("wOF2");
    });
  }
});

/** A JPEG's frame: its SOF marker (0xc0 is baseline) and size, and the APPn segments before it. */
export function jpegFrame(bytes: Buffer): { sof: number; width: number; height: number; app: number[] } {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error("not a JPEG");
  const app: number[] = [];
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) throw new Error(`no marker at ${at}`);
    const marker = bytes[at + 1]!;
    const length = bytes.readUInt16BE(at + 2);
    if (marker >= 0xe0 && marker <= 0xef) app.push(marker);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
      return { sof: marker, height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7), app };
    at += 2 + length;
  }
  throw new Error("no frame header");
}

describe("Tokyo Night background", () => {
  const preset = JSON.parse(read("presets/tokyo-night.json").toString("utf8"));
  const file = String(preset.clip?.file ?? "").replace(/^\.\//, "");
  const row = readme.split("\n").find((line) => line.startsWith(`| \`${file}\` | `)) ?? "";
  const text = (rel: string) => {
    try {
      return read(rel).toString("utf8");
    } catch {
      return "";
    }
  };
  const notice = text("NOTICE");
  const script = text("tools/derive-still.py");

  it("the Tokyo Night preset shows a still from the package", () => {
    expect(preset.clip.name).toBe("Shinjuku intersection");
    expect(file).toMatch(/^assets\/[^/]+\.jpg$/);
    expect(digestRows(readme).has(file), `${file} has a digest row`).toBe(true);
  });

  it("frames the column: the still everywhere, the reading column opaque", () => {
    expect(preset.settings.background).toEqual({ enabled: true, scope: "all", halfOnNewThread: false, opacity: 1, glass: 0, fit: "cover" });
  });

  it("the still is a baseline JPEG of the size its README row gives, with no metadata", () => {
    const frame = jpegFrame(read(file));
    const size = /(\d+)×(\d+)/.exec(row);
    expect(size, "README row has <width>×<height>").not.toBeNull();
    expect(frame.sof).toBe(0xc0);
    expect([frame.width, frame.height]).toEqual([Number(size![1]), Number(size![2])]);
    expect(frame.width / frame.height).toBeCloseTo(16 / 9, 2);
    expect(frame.app).toEqual([0xe0]);
  });

  it("the derivation script names the README's input and output", () => {
    const output = /^OUTPUT_SHA256 = "([0-9a-f]{64})"$/m.exec(script);
    expect(output?.[1]).toBe(digestRows(readme).get(file)?.sha256);
    const input = /^SOURCE_SHA256 = "([0-9a-f]{64})"$/m.exec(script);
    expect(input, "the script pins its source").not.toBeNull();
    expect(readme).toContain(input![1]);
  });

  it("the crop is one 16:9 box inside the source, so a new crop is a one-line change", () => {
    const box = /^CROP_BOX = \((\d+), (\d+), (\d+), (\d+)\)/m.exec(script);
    expect(box, "derive-still.py has CROP_BOX = (left, top, right, bottom)").not.toBeNull();
    const [left, top, right, bottom] = box!.slice(1).map(Number) as [number, number, number, number];
    expect(left >= 0 && top >= 0 && right <= 5392 && bottom <= 3595, "inside the 5392x3595 source").toBe(true);
    expect(Math.abs((right - left) / (bottom - top) / (16 / 9) - 1)).toBeLessThan(0.005);
    expect(script).toContain("if abs(ratio / (16 / 9) - 1) >= 0.005:");
  });

  it("credits the photograph under CC BY 2.0 in the README, its row and NOTICE", () => {
    const credit = '"Shijuku intersection #3" by Franck Michel, CC BY 2.0, cropped and darkened';
    const source = "https://flickr.com/photos/33634811@N07/54106241482";
    for (const [name, text] of [["README", readme], ["NOTICE", notice]] as const) {
      expect(text, name).toContain(credit);
      expect(text, name).toContain(source);
      expect(text, name).toContain("https://creativecommons.org/licenses/by/2.0/");
    }
    expect(row).toContain("CC BY 2.0");
  });
});

// The listing: bb.description is what BB's marketplace shows (and the catalog entry must equal it). It is
// plain text with no links, so it names what the package needs and every licensed asset in words; the full
// credits, with links, are in the README and NOTICE.
describe("the listing", () => {
  const listing: string = manifest.bb.description;
  it("names the BB it needs, as engines.bb says", () => {
    const bb = /^>=(\d+\.\d+(?:\.\d+)?)$/.exec(manifest.engines.bb)?.[1];
    expect(bb, "engines.bb is a >= range").toBeDefined();
    expect(listing).toContain(`Requires BB ${bb} or later.`);
  });
  it("credits each licensed asset: the colour scheme, the photograph (as published, cropped and darkened) and both fonts", () => {
    for (const words of ["Enkia's MIT-licensed colour scheme", "a cropped and darkened version of Franck Michel's “Shijuku intersection #3” (CC BY 2.0)", "Inter", "Fira Code", "SIL Open Font License 1.1"]) expect(listing).toContain(words);
  });
});
