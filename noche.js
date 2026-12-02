import { createCanvasPieces, createWebGL, streetGeometry } from './street.js';

const proxy = 'https://images.higgs.ai/?default=1&output=webp';
const source = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';
const files = {
  day: 'hf_20261125_123040_f513c6f7-07d8-410f-a6de-4545268d7e1f.png',
  night: 'hf_20261125_123132_feb5ca9b-fc48-4930-80a0-a8f2fb824330.png',
  facade: 'hf_20261125_063353_1267b8e6-3e85-4dde-b424-1647f0a4de2e.png',
  band: 'hf_20261125_063406_591aa9e3-ad36-4e74-9aa7-01de368920f9.png',
};
const widths = [1280, 1600, 1920, 2496];
const hold = .40;
const facadeTravel = [0, 0, 1, 2, 3, 6, 10, 15, 22, 30, 40, 51, 64, 79, 95, 112,
  129, 148, 166.5, 185, 203.5, 222, 240.5, 259, 277.5, 296, 314.5, 333, 351.5];
const fan = [0, .005, .012, .019, .021, .03, .043, .061, .082, .109, .141, .176, .216,
  .261, .308, .358, .41, .464, .518, .573, .626, .678, .727, .773, .814, .852, .885,
  .915, .938, .958, .972, .983, .992, .996, .999, 1];
const introDuration = (fan.length - 1) / 30;
const night = [0, .02, .04, .05, .07, .09, .11, .14, .18, .21, .26, .30, .36, .41,
  .48, .54, .60, .67, .74, .79, .85, .91, .98, 1];
const tilt = [0, .25, .5, 1.25, 2.5, 4.25, 6.5, 9.5, 13.25, 17.5, 22.5, 28.25,
  34.25, 40.75, 47.75, 55.25, 62.75, 70.5, 78.5, 86.5, 94.25, 101.5, 108.5,
  114.75, 120.75, 125.75, 130.25, 133.75, 136.5, 138.5, 139.5, 139.75];
const ledge = [1.02, .978, .95, .921, .895, .871, .851, .834, .818, .807, .801, .799];

const hero = document.querySelector('.hero');
const world = hero.querySelector('.world');
const dayPlate = world.querySelector('.day');
const nightPlate = world.querySelector('.night');
const layers = hero.querySelector('#layers');
const band = hero.querySelector('.band');
const halves = [...hero.querySelectorAll('.half')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const assets = {};
const requests = {};

let geometry;
let renderer = null;
let ready = false;
let introStart = null;
let position = 0;
let velocity = 0;
let frame = 0;
let previousTime = null;
let resizeTimer;

history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

function sample(values, index) {
  const x = Math.min(values.length - 1, Math.max(0, index));
  const i = Math.floor(x);
  return values[i] + (values[Math.min(i + 1, values.length - 1)] - values[i]) * (x - i);
}

function imageURL(name, cssWidth, cap = Infinity) {
  const desired = cssWidth * geometry.dpr;
  const width = Math.min(cap, widths.find(value => value >= desired) ?? widths.at(-1));
  return `${proxy}&url=${encodeURIComponent(source + files[name])}&q=85&w=${width}`;
}

function imageURLs() {
  return {
    day: imageURL('day', geometry.plateWidth, 2048),
    night: imageURL('night', geometry.plateWidth, 2048),
    facade: imageURL('facade', Math.max(geometry.width, geometry.height * 1.5)),
    band: imageURL('band', geometry.width),
  };
}

function applyImage(name, image) {
  assets[name] = image;
  if (name === 'day') dayPlate.src = image.src;
  if (name === 'night') nightPlate.src = image.src;
  if (name === 'facade') {
    for (const half of halves) half.querySelector('img').src = image.src;
  }
  if (name === 'band') band.style.backgroundImage = `url("${image.src}")`;
  wake();
}

function requestImage(name, url) {
  if (requests[name]?.url === url) return requests[name].promise;
  if (assets[name]?.src === url) {
    requests[name] = { url, promise: Promise.resolve(assets[name]) };
    return requests[name].promise;
  }
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  image.src = url;
  const promise = image.decode().then(() => {
    if (requests[name]?.url === url) applyImage(name, image);
    return image;
  });
  requests[name] = { url, promise };
  return promise;
}

function preloadImages() {
  return Promise.all(Object.entries(imageURLs()).map(([name, url]) => requestImage(name, url)));
}

function fallback() {
  renderer = null;
  introStart = null;
  layers.replaceChildren();
  layers.style.clipPath = '';
  world.hidden = false;
  halves.forEach(half => { half.hidden = true; });
  wake();
}

function resize() {
  geometry = streetGeometry(hero.clientWidth, hero.clientHeight);
  for (const image of [dayPlate, nightPlate]) {
    image.style.left = `${geometry.left}px`;
    image.style.width = `${geometry.plateWidth}px`;
    image.style.height = `${geometry.plateHeight}px`;
  }
  try {
    renderer?.resize(geometry);
  } catch {
    fallback();
  }
  wake();
}

function refreshImages() {
  const day = assets.day;
  const night = assets.night;
  preloadImages().then(([nextDay, nextNight]) => {
    if (!renderer || (day === nextDay && night === nextNight) ||
        requests.day.url !== nextDay.src || requests.night.url !== nextNight.src) return;
    try {
      renderer.setImages(nextDay, nextNight);
      renderer.resize(geometry);
      wake();
    } catch {
      fallback();
    }
  }).catch(() => {
    // Previously decoded images remain usable during a failed resolution update.
  });
}

function wake() {
  if (ready && !frame) frame = requestAnimationFrame(render);
}

function render(time) {
  frame = 0;
  const elapsed = introStart === null ? Infinity : (time - introStart) / 1000 - hold;
  const introducing = elapsed < introDuration;
  if (!introducing) introStart = null;
  const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
  const target = introducing || scrollRange <= 0 ? 0 : Math.max(0, Math.min(1, window.scrollY / scrollRange));

  if (reduceMotion.matches) {
    position = target;
    velocity = 0;
  } else {
    const dt = previousTime === null ? 1 / 60 : Math.min(.05, (time - previousTime) / 1000);
    const omega = 9;
    const error = position - target;
    // Closed-form step of x'' = ω²(target - x) - 2ωx', holding target fixed for this frame.
    const slope = velocity + omega * error;
    const decay = Math.exp(-omega * dt);
    position = target + (error + slope * dt) * decay;
    velocity = (velocity - omega * slope * dt) * decay;
  }
  const settled = Math.abs(target - position) < 1e-4 && Math.abs(velocity) < 1e-4;
  if (settled) {
    position = target;
    velocity = 0;
  }

  const reel = 113 + position * 35;
  const nightAmount = sample(night, reel - 113);
  const pan = sample(tilt, reel - 116) / 139.75;
  band.style.transform = `translateY(${sample(ledge, reel - 137) * geometry.height}px)`;

  if (renderer) {
    const { width, pieces } = geometry;
    const slide = sample(facadeTravel, elapsed * 30) * width / 664;
    const closed = introducing && slide <= width / 2 + 2;
    halves[0].hidden = halves[1].hidden = !closed;
    if (closed) {
      halves[0].style.transform = `translateX(${-slide}px)`;
      halves[1].style.transform = `translateX(${slide}px)`;
      const inset = Math.max(0, width / 2 - .5 * width / 664 - slide);
      layers.style.clipPath = `inset(0 ${inset}px)`;
    } else {
      layers.style.clipPath = '';
    }
    const offsets = pieces.map(({ travel }) => {
      const lead = Math.max(0, .25 * (.41 - Math.abs(travel) / width));
      return (1 - sample(fan, (elapsed + lead) * 30)) * travel;
    });
    renderer.draw({ offsets, pan, nightAmount, geometry });
  } else {
    world.style.transform = `translateY(${-pan * .2 * geometry.height}px)`;
    dayPlate.style.opacity = assets.day ? 1 : 0;
    nightPlate.style.opacity = assets.night ? (assets.day ? nightAmount : 1) : 0;
  }

  if (introducing || !settled) {
    previousTime = time;
    wake();
  } else {
    previousTime = null;
  }
}

async function start() {
  resize();
  let deadline;
  try {
    const timeout = new Promise((_, reject) => {
      deadline = setTimeout(() => reject(new Error('Opening assets timed out.')), 9000);
    });
    await Promise.race([timeout, Promise.all([preloadImages(), document.fonts.ready])]);
    const { day, night } = assets;
    let webgl;
    try {
      webgl = createWebGL(day, night, fallback);
    } catch {
      // Some browsers expose WebGL2 but disallow shader compilation or texture upload.
    }
    renderer = webgl ?? createCanvasPieces(day, night);
    renderer.resize(geometry);
    layers.replaceChildren(renderer.element);
    introStart = reduceMotion.matches ? null : performance.now();
  } catch {
    fallback();
  } finally {
    clearTimeout(deadline);
    ready = true;
    wake();
    refreshImages();
  }
}

window.addEventListener('scroll', wake, { passive: true });
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    resize();
    if (ready) refreshImages();
  }, 120);
});
window.addEventListener('pageshow', event => {
  if (event.persisted) window.scrollTo(0, 0);
});
reduceMotion.addEventListener('change', () => {
  if (reduceMotion.matches) introStart = null;
  wake();
});

start();
