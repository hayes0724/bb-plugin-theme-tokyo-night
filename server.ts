// The package's whole server: the shared theme server over its manifest, its
// presets and the vendored GenUI Next contract. It answers preset.get and
// install.status, and selects `tokyo-night` on the first install only.
import presetSchema from "./contract/preset.schema.json" with { type: "json" };
import envelopeSchema from "./contract/preset-envelope.schema.json" with { type: "json" };
import manifest from "./package.json" with { type: "json" };
import tokyoNight from "./presets/tokyo-night.json" with { type: "json" };
import { themeServer } from "./shared/theme-server";

export default themeServer({
  manifest,
  presets: { "tokyo-night": tokyoNight },
  contract: { preset: presetSchema, envelope: envelopeSchema },
});
