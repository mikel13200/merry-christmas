const $ = (selector, root = document) => root.querySelector(selector);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLORS = ["#2f6cf0", "#9fd0ff", "#1b3fb8", "#5fb0ff", "#e6f2ff"];

/* ---------- Scenes ---------- */
const scenes = [...$("main").children];

function show(index) {
  bits = bits.filter((bit) => bit.snow);
  if (index === 2) petalRain(40);
  scenes.forEach((scene, i) => { scene.hidden = i !== index; });
  document.body.dataset.scene = index;
  scrollTo(0, 0);
  $("h1, h2", scenes[index]).focus({ preventScroll: true });
}

// Fades from one page into the next. Only the book has turning pages.
// A browser that cannot do it switches at once.
function fadeTo(change) {
  if (document.startViewTransition) document.startViewTransition(change).ready.catch(() => {}); // a skipped fade still switches
  else change();
}

let startingOver = false;
// The phone's back button goes to the previous scene instead of leaving the page.
history.replaceState({ scene: 0 }, "");
addEventListener("popstate", (event) => {
  const change = () => {
    if (startingOver) closeEnding();
    show(event.state?.scene ?? 0);
  };
  $(".viewer").close();
  if (event.hasUAVisualTransition) change(); // the phone already animates its own back swipe
  else fadeTo(change);
});
document.querySelectorAll("[data-next]").forEach((button) => {
  button.addEventListener("click", () => {
    const next = scenes.findIndex((scene) => scene.contains(button)) + 1;
    history.pushState({ scene: next }, "");
    fadeTo(() => show(next));
  });
});

/* ---------- Music ---------- */
const music = $("#music");
const musicButton = $(".music");
const GESTURES = ["click", "touchend", "keydown"];

// Browsers block sound until the first tap, so keep trying until it really plays.
function startMusic(event) {
  if (event && musicButton.contains(event.target)) return; // the button's own click handles it
  music.play().catch(() => {});
}
GESTURES.forEach((name) => addEventListener(name, startMusic));
music.addEventListener("play", () => {
  GESTURES.forEach((name) => removeEventListener(name, startMusic));
  musicButton.setAttribute("aria-pressed", "true");
});
music.addEventListener("pause", () => musicButton.setAttribute("aria-pressed", "false"));
musicButton.addEventListener("click", () => {
  if (music.paused) startMusic();
  else music.pause();
});

// The tap that opens the gate is what lets the music play on the first page.
// Where the browser allows sound right away, the gate opens by itself.
const gate = $(".gate");
gate.showModal();
const openGate = () => { if (gate.open) fadeTo(() => gate.close()); };
gate.addEventListener("click", openGate);
music.play().then(openGate, () => {});

/* ---------- Falling snow and petals ---------- */
const canvas = $("#fall");
const ctx = canvas.getContext("2d");
let bits = [];

function load(name) {
  const image = new Image();
  image.src = `flowers/${name}.webp`;
  return image;
}
const PETALS = [1, 2, 3, 4].map((n) => load(`petal${n}`));

function resize() {
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function snowflake() {
  return { snow: true, x: Math.random() * innerWidth, y: Math.random() * innerHeight, size: 1 + Math.random() * 2.2, vx: 0, vy: 0.3 + Math.random() * 0.6, turn: Math.random() * 7 };
}

function petals(x, y, count, spread = 5) {
  if (calm) return;
  for (let i = 0; i < count; i++) {
    bits.push({ x, y, size: 14 + Math.random() * 14, vx: (Math.random() - 0.5) * spread * 2, vy: -Math.random() * spread, turn: Math.random() * 7, petal: PETALS[i % PETALS.length] });
  }
}

function petalRain(count) {
  if (calm) return;
  for (let i = 0; i < count; i++) {
    bits.push({ x: Math.random() * innerWidth, y: -Math.random() * innerHeight, size: 16 + Math.random() * 16, vx: 0, vy: 1, turn: Math.random() * 7, petal: PETALS[i % PETALS.length] });
  }
}

let last = 0;
function fall(now) {
  // Measured against 60 frames a second, so 120Hz phones do not fall twice as fast.
  const step = Math.min((now - last) / 16.7, 4);
  last = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter((bit) => bit.snow || bit.y < innerHeight + 40);
  for (const bit of bits) {
    bit.turn += 0.03 * step;
    bit.x += (bit.vx + Math.sin(bit.turn) * 0.4) * step;
    bit.y += bit.vy * step;
    if (bit.snow) {
      if (bit.y > innerHeight) { bit.y = -5; bit.x = Math.random() * innerWidth; }
      ctx.fillStyle = "#fffc";
      ctx.beginPath();
      ctx.arc(bit.x, bit.y, bit.size, 0, 7);
      ctx.fill();
    } else if (bit.petal.naturalWidth) {
      bit.vx *= 0.98 ** step;
      bit.vy = Math.min(bit.vy + 0.05 * step, 1.8);
      ctx.save();
      ctx.translate(bit.x, bit.y);
      ctx.rotate(bit.turn * 0.6);
      ctx.scale(1, Math.cos(bit.turn * 1.4)); // turns edge-on and over, like a real petal
      ctx.drawImage(bit.petal, -bit.size / 2, -bit.size / 2, bit.size, bit.size);
      ctx.restore();
    }
  }
  requestAnimationFrame(fall);
}

if (!calm) {
  addEventListener("resize", resize);
  resize();
  bits = Array.from({ length: 45 }, snowflake);
  requestAnimationFrame(fall);
}

/* ---------- 1. Parol and garland ---------- */
function drawParol() {
  const point = (radius, degrees) => {
    const angle = ((degrees - 90) * Math.PI) / 180;
    return `${(radius * Math.cos(angle)).toFixed(1)} ${(radius * Math.sin(angle)).toFixed(1)}`;
  };
  let frill = "", star = "", tails = "";
  for (let i = 0; i < 30; i++) {
    frill += `<circle class="piece" style="--i:${i % 5}" cx="${point(107, i * 12).split(" ")[0]}" cy="${point(107, i * 12).split(" ")[1]}" r="10" fill="${COLORS[i % 5]}"/>`;
  }
  for (let i = 0; i < 5; i++) {
    const angle = i * 72;
    star += `<g class="piece" style="--i:${i}">
      <path d="M${point(94, angle + 9)}A94 94 0 0 1 ${point(94, angle + 63)}L${point(44, angle + 36)}Z" fill="${COLORS[(i + 2) % 5]}" opacity=".75"/>
      <path d="M0 0L${point(100, angle)}L${point(42, angle - 36)}Z" fill="#f4f9ff"/>
      <path d="M0 0L${point(100, angle)}L${point(42, angle + 36)}Z" fill="${COLORS[i]}"/>
      <path d="M0 0L${point(56, angle)}L${point(24, angle - 36)}Z" fill="${COLORS[(i + 1) % 5]}"/>
      <path d="M0 0L${point(56, angle)}L${point(24, angle + 36)}Z" fill="#ffe2a0"/>
    </g>`;
  }
  for (const x of [-64, 64]) {
    for (let i = -3; i <= 3; i++) {
      tails += `<path class="piece" style="--i:${i + 3}" d="M${x} 92q${i * 5} 40 ${i * 4} ${96 - Math.abs(i) * 9}" stroke="${COLORS[(i + 5) % 5]}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;
    }
    tails += `<circle class="piece" style="--i:2" cx="${x}" cy="94" r="11" fill="#ffe2a0"/>`;
  }
  return `<svg viewBox="-130 -140 260 350" aria-hidden="true"><path class="cord" d="M0-115V-240"/>${tails}${frill}${star}</svg>`;
}

$(".parol").innerHTML = drawParol();
gate.addEventListener("close", () => setTimeout(() => document.body.classList.add("lit"), 900)); // it lights up by itself

let audio;
function chime(frequency, delay = 0) {
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  const start = audio.currentTime + delay;
  // The quieter, higher second tone is what makes it sound like a bell.
  for (const [ratio, volume, length] of [[1, 0.22, 1.1], [2.76, 0.05, 0.5]]) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = frequency * ratio;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + length);
  }
}

const NOTES = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 };

const garland = $(".garland");
garland.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0Q50 200 100 0"/></svg>`;
for (let i = 0; i < 6; i++) {
  const x = (i + 0.5) / 6;
  const bulb = document.createElement("span");
  bulb.className = "bulb";
  bulb.style.cssText = `left:${x * 100}%;top:${400 * x * (1 - x)}%;--c:${COLORS[i % 5]}`;
  garland.append(bulb);
}

/* ---------- 2. Memories ---------- */
function picture(index, alt) {
  const image = new Image();
  image.loading = "lazy";
  image.alt = alt;
  image.onerror = () => {
    image.onerror = null;
    image.className = "stand-in";
    image.src = "flowers/bouquet.webp";
  };
  image.src = CONTENT.memories[index].src;
  return image;
}

function side(className, ...children) {
  const element = document.createElement("div");
  element.className = `side ${className}`;
  element.append(...children);
  return element;
}

const sides = CONTENT.memories.map((memory, i) => {
  const card = document.createElement("button");
  const date = document.createElement("span");
  card.type = "button";
  card.className = "polaroid";
  card.style.setProperty("--tilt", `${[-1.5, 1, -1, 1.5][i % 4]}deg`);
  date.textContent = memory.date;
  card.append(picture(i, ""), date);
  card.addEventListener("click", () => { openMemory(i); viewer.showModal(); });
  return side("", card);
});

const coverFlowers = new Image();
coverFlowers.src = "flowers/bouquet.webp";
coverFlowers.alt = "";
const coverDates = document.createElement("p");
coverDates.textContent = `${CONTENT.memories[0].date} - ${CONTENT.memories.at(-1).date}`;
sides.at(-1).classList.add("last");
sides.at(-1).append($(".memories [data-next]")); // the way out comes after the last picture
sides.unshift(side("cover", coverFlowers, coverDates));
if (sides.length % 2 === 0) sides.push(side("")); // an odd number of pictures leaves the last page empty
sides.push(side("cover"));

// Each leaf of the book has a front and a back.
const book = $(".book");
const pages = $(".pages");
const leaves = [];
for (let i = 0; i < sides.length; i += 2) {
  const leaf = document.createElement("div");
  leaf.className = "leaf";
  leaf.append(sides[i], sides[i + 1]);
  leaves.push(leaf);
}
pages.append(...leaves);

const onePage = matchMedia("(max-width: 699px)"); // the same width as in style.css
const lastSide = CONTENT.memories.length;
let at = 0; // the side being looked at: 0 is the cover, 1 is the first picture

function openAt(target) {
  at = Math.max(0, Math.min(target, lastSide));
  const turned = Math.ceil(at / 2); // how many leaves lie on the left
  leaves.forEach((leaf, i) => {
    leaf.classList.toggle("turned", i < turned);
    leaf.style.zIndex = i < turned ? i + 1 : leaves.length - i;
    leaf.hidden = i < turned - 3 || i > turned + 2; // only the nearby pictures load
    leaf.children[0].inert = i !== turned || (onePage.matches && at % 2 === 1);
    leaf.children[1].inert = i !== turned - 1 || (onePage.matches && at % 2 === 0);
  });
  pages.classList.toggle("closed", at === 0);
  pages.classList.toggle("on-left", at % 2 === 1);
  pages.classList.toggle("on-right", at % 2 === 0);
  $(".turn.back").hidden = at === 0;
  $(".turn.forward").hidden = onePage.matches ? at === lastSide : turned === Math.ceil(lastSide / 2);
}

function turn(direction) {
  const turned = Math.ceil(at / 2);
  if (onePage.matches) openAt(at + direction);
  else openAt(direction > 0 ? turned * 2 + 1 : turned * 2 - 2);
}
openAt(0);
onePage.addEventListener("change", () => openAt(at));

$(".turn.back").addEventListener("click", () => turn(-1));
$(".turn.forward").addEventListener("click", () => turn(1));
book.addEventListener("click", (event) => {
  if (!event.target.closest("button")) turn(event.clientX > innerWidth / 2 ? 1 : -1);
});
let touchX = 0;
book.addEventListener("touchstart", (event) => { touchX = event.touches[0].clientX; }, { passive: true });
book.addEventListener("touchend", (event) => {
  const moved = event.changedTouches[0].clientX - touchX;
  if (Math.abs(moved) > 40) turn(moved < 0 ? 1 : -1);
});

const viewer = $(".viewer");
let current = 0;

function openMemory(index) {
  const total = CONTENT.memories.length;
  current = (index + total) % total;
  const memory = CONTENT.memories[current];
  $(".frame").replaceChildren(picture(current, `Our picture from ${memory.date}`));
  $("figcaption", viewer).textContent = memory.date;
}

$(".prev").addEventListener("click", () => openMemory(current - 1));
$(".next").addEventListener("click", () => openMemory(current + 1));
$(".close").addEventListener("click", () => viewer.close());
viewer.addEventListener("close", () => openAt(current + 1)); // the book follows to the last picture seen
viewer.addEventListener("click", (event) => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") openMemory(current - 1);
  if (event.key === "ArrowRight") openMemory(current + 1);
});

/* ---------- 3. Bouquet ---------- */
const bouquet = $(".bouquet");
bouquet.addEventListener("click", () => {
  const box = bouquet.getBoundingClientRect();
  petals(box.x + box.width / 2, box.y + box.height * 0.3, 16);
  bouquet.classList.remove("shake");
  void bouquet.offsetWidth;
  bouquet.classList.add("shake");
});

/* ---------- 4. Letter, question ---------- */
const letter = $(".letter");
const ask = $(".ask");
const reply = $(".reply");

for (const text of CONTENT.letter) {
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  $(".letter-body").append(paragraph);
}
if (CONTENT.from) {
  const sign = document.createElement("p");
  sign.className = "sign";
  sign.textContent = CONTENT.from;
  $(".letter-body").append(sign);
}
$(".question").textContent = CONTENT.question;
$(".yes").textContent = CONTENT.yes;
$(".later").textContent = CONTENT.later;
if (CONTENT.messageLink) {
  $("a", reply).href = CONTENT.messageLink;
  $("a", reply).hidden = false;
}
  
$(".note").hidden = !CONTENT.emailKey;

function answer(choice, text) {
  // shortcut: a failed email is not retried or shown; the reply also asks for a message.
  if (CONTENT.emailKey) {
    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: CONTENT.emailKey, subject: "Kya answered", answer: choice }),
      keepalive: true, // still sends if the page is closed right after the tap
    }).catch(() => {});
  }
  $("p", reply).textContent = text;
  ask.hidden = true;
  reply.hidden = false;
  reply.focus();
}
$(".yes").addEventListener("click", () => {
  answer(CONTENT.yes, CONTENT.yesReply);
  letter.style.zIndex = "auto"; // now the petals may fall over the letter too
  petalRain(180);
  [NOTES.C, NOTES.E, NOTES.G, NOTES.C * 2, NOTES.E * 2].forEach((note, i) => chime(note, i * 0.15));
});
$(".later").addEventListener("click", () => answer(CONTENT.later, CONTENT.laterReply));
$(".change").addEventListener("click", () => { reply.hidden = true; ask.hidden = false; $(".yes").focus(); });
function closeEnding() {
  startingOver = false;
  reply.hidden = true;
  ask.hidden = false;
  letter.style.zIndex = "";
  openAt(0);
}
// Not a reload: that would cut the music.
$(".restart").addEventListener("click", () => {
  startingOver = true; // the answer clears during the fade, not before it
  history.go(-3); // back to the first page, so the phone's back button still works there
});
