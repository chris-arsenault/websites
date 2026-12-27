// Bake the solid surfaces once, at macro-view resolution. The projection
// looks slightly down at the melt pool and the turned brass holder.
const { sqrt, exp, sin, cos, abs, max, min } = Math;
const slope = .18;
const bell = x => exp(-x * x);
const clamp = x => min(1, max(0, x));

function surface(width, height, scale, top, shade) {
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext('2d');
  const image = context.createImageData(canvas.width, canvas.height);
  let seed = 607;
  function plot(i, j, r, g, b) {
    const index = j * canvas.width + i;
    const p = index * 4;
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    const grain = seed / 2147483648;
    image.data[p] = r + grain * 6;
    image.data[p+1] = g + grain * 5;
    image.data[p+2] = b + grain * 4;
    image.data[p+3] = 255;
  }
  for (let i = 0; i < canvas.width; i++) {
    const x = (i + .5) / scale - width / 2;
    for (let j = 0; j < canvas.height; j++) {
      const y = top - (j + .5) / scale;
      shade(plot, i, j, x, y);
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

// Small solidified rivulets on the cylindrical wall.
function ridge(x, d, center, length, radius) {
  if (abs(x - center) > 5 || d > length + 4) return 0;
  const u = x - center - .19 * sin(.39 * d + center) - .15 * sin(.63 * d);
  const tip = bell((d - length) / (radius * 1.64));
  const width = radius * (.62 + tip * .38 + .95 * bell(d / 5));
  const end = max(0, d - length);
  return radius * (.55 + .61 * tip) * exp(-(u*u + end*end) / (width*width));
}

function relief(x, d) {
  return ridge(x,d,-6.8,24,1.15) + ridge(x,d,-4.5,10,.83) +
    ridge(x,d,2.8,5,1.35) + ridge(x,d,7.9,14,.96) +
    .10 * sin(x * 2 + d * .6) * bell(d / 7) + .008 * sin(3*x + sin(d/3));
}

export function rimHeight(x) {
  return 1.42 + .68 * sin(x * .54) - .28 * cos(x * .98) + .13 * sin(x * 1.85) - slope * sqrt(10.5**2 - x*x);
}

// The thermal layer follows the descending pool while the solidified
// drips and the ambient reflection stay fixed relative to the holder.
function waxPixel(thermal) {
  return function shade(plot, i, j, x, y) {
    const radius = 10.5;
    if (abs(x) >= radius) return;
    const z = sqrt(radius ** 2 - x*x);
    const edge = z * slope;
    const rim = rimHeight(x);
    if (thermal && y > rim) {
      const back = edge + 1.42 + z/10 * (.55 * sin(x * .86) - .6 * cos(x * .39)) + .35 * sin(x * .54);
      if (y > back) return;
      const pool = Math.hypot(x, y / slope);
      const reflection = bell((x - .5) / 1.5) * bell((y + .53) / .95);
      const line = bell((pool - 8.7) / .54);
      const hollow = bell(pool / 5) + .41 * bell((y-2.1)/.6);
      const light = 1 - .84 * hollow + .3 * line + .38 * bell((back-y)/.35);
      plot(i,j, 180 + 81*light + 180*reflection, 64 + 122*light + 170*reflection,
        29 + 46*light + 200*reflection + 73*line);
      return;
    }
    const d = rim - y;
    if (thermal) {
      const top = exp(-d / 13);
      const transmission = exp(-d / 9) * (.98 + .3*x*x/110);
      const glint = bell(d / .47) * (42 + 28*cos(x));
      plot(i,j,195*top+glint,99*top+33*transmission+glint,24*transmission+glint);
      return;
    }
    const h = relief(x,-y);
    const dx = (relief(x+.04,-y) - h) / .04;
    const dy = (relief(x,-y-.04) - h) / .04;
    const nx = x / z - dx, ny = -dy;
    const norm = Math.hypot(nx,ny,1);
    const diffuse = max(0, (-.77*nx + .32*ny + .54) / norm);
    const highlight = max(0, (-.55*nx + .32*ny + .77) / norm) ** 38;
    const occlusion = 1 - .28 * bell((x-6)/5) - .16 * clamp(-dy);
    const body = (42 + 72*diffuse + 35*z/10.5 + 38*highlight + 11*h) * occlusion;
    const bounce = 17 * bell((y+56) / 8);
    const glint = highlight * 22;
    plot(i,j,body+bounce+glint,body*.78+glint,body*.46+13*diffuse+glint);
  };
}

// A radial section through the holder, from the foot over the rolled
// outer edge, up the inside of the saucer and around the socket.
const profile = [
  [17,0],[19,.2],[19.4,.65],[19,1],[17,1.35],[19,1.6],
  [23,1.9],[28,2.8],[32,4.2],[35,5.8],[36.5,7.2],
  [36.9,7.8],[36.8,8.22],[36.5,8.52],[36,8.55],[35.7,8.18],
  [35.5,7.55],[33,5.85],[30,4.7],[26,3.7],[21,3.15],[17,3.1],
  [15,3.4],[14,3.92],[14.1,4.5],[13.9,4.88],[13,5.25],[12.3,5.7],
  [11.85,6.7],[11.85,12.1],[12.1,12.35],[12.5,12.55],[12.6,13.05],
  [12.45,13.5],[12,13.8],[10.7,13.8],[10.55,13.5],[10.55,5],[0,5]
];

// Intersect a parallel viewing ray with each conical band of the lathe.
// Reflections approximate the window, dark room, and central light.
const bands = profile.slice(1).map(([r1,y1],k) => {
  const [r,y] = profile[k];
  const dr = r1-r, dy = y1-y;
  const norm = Math.hypot(dr,dy);
  return { r,y,dr,dy, outer: max(r,r1), nr:dy/norm, up:-dr/norm };
});

function brassPixel(plot, i, j, x, y) {
  if (abs(x) > 36.9) return;
  let front = -Infinity, band;
  for (const face of bands) {
    const {r,y:bottom,dr,dy,outer} = face;
    if (abs(x) > outer || abs(y-bottom) > abs(dy) + outer*slope) continue;
    // y + slope*z = bottom + t*dy, x² + z² = (r + t*dr)².
    const q = bottom-y;
    const a = dy*dy - (slope*dr)**2;
    const b = dy*q - slope*slope*r*dr;
    const c = q*q + slope*slope*(x*x-r*r);
    const delta = b*b - a*c;
    if (delta < 0) continue;
    for (const sign of [-1,1]) {
      const t = (-b + sign*sqrt(delta))/a;
      if (t < 0 || t > 1) continue;
      const z = (q+t*dy)/slope;
      if (z > front) { front = z; band = face; }
    }
  }
  if (!band) return;
  const r = Math.hypot(x,front);
  const u = x/r, v = front/r;
  const {nr,up} = band;
  const altitude = y + slope*front;
  const view = nr*v + up*slope;
  const reflected = 2*view*up - slope;
  const angle = Math.atan2(2*view*nr*u, 2*view*nr*v-1);
  const window = bell((angle+1.26)/.21) + .58*bell((angle+1.67)/.3);
  const warm = bell((angle-.82)/.43) + .31*bell((angle-2.58)/.55);
  const fire = bell((reflected - .89)/.13) * bell((u-.04)/.28);
  const edge = bell((reflected - .48)/.23);
  const wear = sin(x*9 + sin(y*8)) * sin(y*12 + v*27) + .6*cos(altitude*36) + sin(12*r);
  const patina = .93 + .035*wear + .05*sin(angle*16 + sin(r*3));
  const illumination = clamp((altitude-1) / 3) * clamp((r-11)/10 + altitude/16);
  const ambient = 23 + 34*max(0,up) + 5*wear;
  const spec = 180*window + 122*warm + 94*edge + 65*bell(u/.19);
  const intensity = (ambient + spec * (.33 + .67*max(0,reflected)) +
    86*max(0,up)**6 + 380*fire) * patina * (.29+.71*illumination);
  plot(i,j,intensity, intensity*.64+23*window, intensity*.28 + 58*window + 92*fire);
}

export const holder = surface(76, 28, 12, 21, brassPixel);
export const candle = surface(24, 72, 16, 6, waxPixel(false));
export const melt = surface(24, 72, 16, 6, waxPixel(true));
