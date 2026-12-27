// Volumes in mm³ of solid-equivalent wax. The steady flame draws from an
// established pool. Extra melt fills it to the rim, then the meniscus
// unpins and drains through a low spot until it pins again. The excess
// melt fraction, pinning and film sizes are estimates for this candle.
export const excess = .13;
const full = 360;
const initial = full - .55;
const bottom = 3.6; // height at the dish
const rate = 5.8; // mm³/s draining over the lip
const head = 8; // volume held in the leading bead
// Local defects in the lip. Position across the face, volume released
// before repinning, and film cross section left on the way down.
const outlets = [
  [-6.2, 78, .44], [3.8, 25, .64], [8.5, 63, .49],
  [-3.8, 15, .72], [7.3, 19, .73], [-8.6, 32, .55]
];

// Evaluate a run from its cumulative discharge. The meniscus must build
// a bead before it can travel. Wax behind the bead adheres to the wall.
// As the rim recedes it melts the tops of old trails back into the pool.
function run(event, time, top) {
  const { start, x, volume, film, origin } = event;
  const released = Math.min(volume, (time - start) * rate);
  const height = Math.max(bottom, origin - Math.max(0, released - head) / film);
  const coating = (origin - height) * film;
  const excessTime = Math.max(0, time - start - volume / rate);
  const arriving = height === bottom ? Math.max(0, released - coating - head) + excessTime*rate : 0;
  const bead = Math.min(released, Math.max(0, head - arriving),
    time < start + volume / rate ? head : Math.max(0, (top - height) * 6));
  const onWall = Math.max(0, top - height) * film + bead;
  const dish = height === bottom ? released - coating - bead : 0;
  return { x, height, film, bead, onWall, dish, wet: Math.exp(-excessTime / 12) };
}

export function waxFlow(volumeRate, recession, duration) {
  const topAt = t => 78 - t * recession;
  const events = [];
  // A short event list lets a time jump, pause or reset use the same wax
  // history. Find each fill time by balancing the pool with old deposits.
  function state(t) {
    const trails = [];
    let dish = 0, wall = 0;
    const top = topAt(t);
    let pool = initial + t * volumeRate * excess;
    for (const event of events) {
      if (event.start > t) break;
      const trail = run(event, t, top);
      wall += trail.onWall;
      dish += trail.dish;
      trails.push(trail);
      pool -= trail.onWall + trail.dish;
    }
    return { pool, trails, dish, wall, level: (pool - full) / 235 };
  }

  let end = 0;
  while (end < duration && state(duration).pool >= full) {
    let low = end, high = duration;
    while (high - low > .0001) {
      const mid = (low + high) / 2;
      if (state(mid).pool < full) low = mid;
      else high = mid;
    }
    const [x, volume, dryFilm] = outlets[events.length % outlets.length];
    // A wax-lined channel retains less of each subsequent run.
    const lined = events.some(e => e.x === x && e.volume > head + (e.origin - bottom) * e.film);
    const film = lined ? dryFilm / Math.sqrt(1 + Math.floor(events.length / outlets.length)) : dryFilm;
    events.push({ start: high, origin: topAt(high), x, volume, film });
    end = high + volume / rate;
  }

  return state;
}
