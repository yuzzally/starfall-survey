// STARFALL SURVEY — seeded random numbers.
// One job: a deterministic mulberry32 generator plus small helpers, so a
// sector built from one seed always looks the same.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A stable per-site scatter of crater / detail dots, derived from one seed.
export function scatter(rng, count, radius) {
  const dots = [];
  for (let i = 0; i < count; i += 1) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * radius * 0.82;
    dots.push({
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist,
      r: 2 + rng() * radius * 0.09,
      shade: 0.75 + rng() * 0.45,
    });
  }
  return dots;
}
