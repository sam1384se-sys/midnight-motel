/* ===== CORE: maths, seeded random, text registry ===== */
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const wrapA = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
const lerpA = (a, b, t) => a + wrapA(b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const dist2 = (ax, az, bx, bz) => { const x = ax - bx, z = az - bz; return x * x + z * z; };
const dist = (ax, az, bx, bz) => Math.sqrt(dist2(ax, az, bx, bz));
/* mulberry32: the same seed gives both players the same motel */
function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = n => (r() * n) | 0;
  r.range = (a, b) => a + r() * (b - a);
  r.pick = arr => arr[(r() * arr.length) | 0];
  r.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
  return r;
}
const hash1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* Every on-screen sentence is registered once, so the network only sends its index. */
const TXT = [];
let LANG = 'fa';
const TXI = new Map();
const T = (en, fa) => { const k = en + '|' + fa; let i = TXI.get(k); if (i === undefined) { i = TXT.push([en, fa]) - 1; TXI.set(k, i); } return i; };
/* online each player can carry a name of their own: [instead of Saman, instead of Aria]; every line, subtitle and note then uses it */
let NAMES = null; const NRE = /سامان|آریا|\bsaman\b|\baria\b/gi, cleanName = s => String(s == null ? '' : s).replace(/[<>&"'`\\\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
const own = s => s.replace(NRE, m => { const n = NAMES[/^[sس]/i.test(m) ? 0 : 1]; return !n ? m : m === 'ARIA' ? n.toUpperCase() : n; });
const tx = i => { if (i == null || i < 0 || !TXT[i]) return ''; const s = TXT[i][LANG === 'fa' ? 1 : 0]; return NAMES ? own(s) : s; };
const faNum = s => LANG === 'fa' ? String(s).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(s);
/* Spoken lines: speaker 0 narrator, 1 Saman, 2 Aria, 3 Night Manager, 4 phone / radio */
const LINES = [];
const Ln = (who, en, fa) => LINES.push({ who, t: T(en, fa) }) - 1;
const SPEAKER = [-1, T('Saman', 'سامان'), T('Aria', 'آریا'), T('Night Manager', 'مدیر شب'), T('Voice', 'صدا')];
