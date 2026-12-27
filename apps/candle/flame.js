import { section } from './physics.js';

const scale = 6;
const radius = 10 * scale;
const image = document.createElement('canvas');
image.width = 2 * radius;
image.height = 42 * scale;
const ctx = image.getContext('2d');
const frame = ctx.createImageData(image.width, image.height);

function smooth(a, b, x) {
  const f = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return f * f * (3 - 2 * f);
}

// Optical approximation. Hot soot on the rich side of the reaction sheet
// radiates a continuum. Sample Planck's law at three visible wavelengths.
// Absolute exposure, soot concentration and blue chemiluminescence are
// artistic fits, not predictions of a chemical kinetics solver.
function spectrum(nm, temperature) {
  return (650 / nm) ** 5 / Math.expm1(1.4388e7 / (nm * temperature));
}

const red = [], green = [], blue = [], reaction = [];
for (let i = 0; i <= 4000; i++) {
  const ratio = i / 1000;
  const rich = Math.max(0, ratio - 1);
  const temperature = 1673 - 500 * rich / (1 + rich);
  const soot = smooth(.99, 1.24, ratio) * (1 - smooth(1.55, 3.9, ratio));
  red.push(soot * spectrum(650, temperature) * 1e6);
  green.push(soot * spectrum(550, temperature) * 1e6);
  blue.push(soot * spectrum(450, temperature) * 1e6);
  reaction.push(Math.exp(-60 * (ratio - 1) ** 2));
}

const gaussian = new Float32Array(radius);
const expose = energy => 255 * Math.sqrt(-Math.expm1(-energy));

// Integrate the optically thin emission along each viewing ray. Reuse
// each half-section by symmetry, then project around the local axis.
export function flame(t, exposure) {
  const pixels = frame.data;
  pixels.fill(0);
  for (let row = 0; row < image.height; row++) {
    const mm = 46 - (row + .5) / scale;
    const { ratio, width2, offset } = section(mm, t, exposure);
    const center = Math.floor(offset * scale) + radius;
    const fraction = offset * scale % 1;
    const light = 2 / scale * smooth(9, 19, mm) ** 2 * 9;
    const base = .29 * (1 - smooth(9, 16, mm)) * smooth(4, 5.2, mm);
    for (let i = 0; i < radius; i++) gaussian[i] = Math.exp(-((i / scale) ** 2) / width2);

    for (let x = 0; x < radius; x++) {
      const peak = ratio * gaussian[x] * 1000;
      if (peak < 600) break;
      let r = 0, g = 0, b = 0, band = 0;
      for (let depth = 0; depth < radius; depth++) {
        const j = Math.floor(peak * gaussian[depth]);
        if (j < 600) break;
        if (j > 4000) continue;
        const w = depth === 0 ? .5 : 1;
        r += red[j] * w;
        g += green[j] * w;
        b += blue[j] * w;
        band += reaction[j] * w;
      }
      // Oxygen reaching the outside of the plume consumes soot first.
      // Narrow the luminous region as the mixture approaches burnout.
      const burnout = smooth(15, 42, mm);
      const edge = Math.min(1, x/(scale * 6));
      const penetration = Math.exp(-burnout * (x/scale)**2 / Math.max(.12, 6 * (ratio-1)));
      const darkCore = smooth(12, 19, mm + edge ** 2 * 8);
      const emission = light * penetration * darkCore;
      const glow = band * base * 2 / scale * (.26 + .74 * edge);

      const left = (row * image.width + center - x) * 4;
      const right = left + 8 * x;
      pixels[right] = pixels[left] = expose(r * emission + .041 * glow);
      pixels[right+1] = pixels[left+1] = expose(g * emission * .72 + .30 * glow);
      pixels[right+2] = pixels[left+2] = expose(b * emission * 1.7 + glow);
      pixels[right+3] = pixels[left+3] = 255;
    }
    // Fractional-pixel displacement keeps the flame contour continuous.
    const start = row * image.width * 4;
    for (let p = start + image.width * 4 - 1; p >= start + 4; p--) {
      pixels[p] += fraction * (pixels[p-4] - pixels[p]);
    }
  }
  ctx.putImageData(frame, 0, 0);
  return image;
}
