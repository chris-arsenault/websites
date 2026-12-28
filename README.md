# Websites

Personal Arcana pages published on [Frontier Arcana](https://frontierarcana.com/).

- [RU-AI](https://frontierarcana.com/ru-ai/) is an esoteric verification quiz with Human and Cat modes.
- [Perihelion & Daughters](https://frontierarcana.com/perihelion-and-daughters/) is a vibe alignment shop: thirty-three astrologies on a 3D sky and globe, time travel, and a daily reading for your birth date.
- [XHG111Delta](https://frontierarcana.com/xhg111delta/) is a higher-dimensional fractal flight simulator with keyframed 4K loop export. The first tap or click starts the sound. Press Esc or tap again to open the controls.

Add a page at `apps/<name>/index.html` and put its assets in the same folder.
Use lowercase letters, digits and hyphens in the folder name. A push to `main`
publishes every page at `https://frontierarcana.com/<name>/`.

See the [Frontier Arcana integration guide](https://raw.githubusercontent.com/chris-arsenault/frontier-arcana/main/INTEGRATION.md) for page rules and the Claude API.

## Build

With Node 24, run `corepack enable`, `pnpm install --frozen-lockfile` and
`pnpm run build`. Serve `dist/apps/` on localhost to preview the published layout.
Plain page folders are copied unchanged. A self-contained page can put
`<!-- bundle sound.ts as FlightSound -->` inside a script tag to inline a Vite
library entry and its imports. Only the finished HTML is published for that page.
The publish workflow sends `dist/` to Frontier Arcana using its folder layout.
The scheduled workflow updates the Voltaflora lockfile after upstream CI and
a local build pass.

## XHG111Delta flight

The flight is an endless descent. `world.size` is the visitor's size in units of
the first fold and shrinks as they enter smaller chambers. Speed, detail and fog
all follow it. `explore` finds the next chamber, `face` turns the N-dimensional
view into it, and `descend` leaves behind folds whose features are beyond the
horizon by moving the camera through them. A flat surface
still in view comes along as a plane in `world.faces`. `ascend` undoes each step
from `world.past` on the way back out. `clearance` in JavaScript and `field`
in the shader follow the same fold, so change both together.

## XHG111Delta sound

[Fold space](apps/xhg111delta/fold-space.vf) contains the synth, modulation
curves and fixed loop. [sound.ts](apps/xhg111delta/sound.ts) maps Display and
Math settings to eight macro knobs. Manual changes, drift and timeline playback
share the same normalized values. Sound has its own transport.

Scene JSON stores the reference and bindings under `voltaflora`. For example,
this subset controls twist and reflected sound with the bundled project.

```json
{
  "voltaflora": {
    "source": "fold-space.vf",
    "bindings": { "twist": "space.A", "reflection": "space.C" }
  }
}
```

Replace `source` with `seedbank` and a public project slug or `document` and
plain Voltaflora project or self-playing patch text. Each binding pairs a slider
key with a knob in that document. A direct address like `filter.Cutoff` works
too. Older scenes use Fold space. Standalone HTML embeds the engine and captures
the document for Seedbank references. The bundled project works offline.
Projects with external sample banks still depend on access to those assets.
WebM exports contain video only.
