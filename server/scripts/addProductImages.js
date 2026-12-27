/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/scripts/addProductImages.js
 * Author: YourboyGeoff
 *
 * Creates an illustration (SVG file) for each sample product and saves its
 * address in the database. Run it from the project root:
 *
 *   node server/scripts/addProductImages.js            (create files + update database)
 *   node server/scripts/addProductImages.js --force    (also replace images already set)
 *   node server/scripts/addProductImages.js --files-only
 */
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', '..', 'public', 'images', 'products');

// Soft background colours for each category.
const THEMES = {
  electronics: ['#e0e7ff', '#c7d2fe'],
  clothing: ['#ffe4e6', '#fecdd3'],
  books: ['#fef3c7', '#fde68a'],
  home: ['#d1fae5', '#a7f3d0'],
};

// Wraps a drawing in the common 600 x 600 canvas with a soft background.
function frame(theme, inner) {
  const [c1, c2] = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/>
      <stop offset="1" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="300" r="205" fill="#ffffff" opacity="0.4"/>
  ${inner}
</svg>
`;
}

// A soft shadow on the ground under an object.
function shadow(cx, cy, rx) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${Math.round(rx * 0.12)}" fill="#0f172a" opacity="0.14"/>`;
}

// ---------- The drawings ----------

function headphones() {
  return `${shadow(300, 440, 150)}
  <path d="M178 330 C178 168 422 168 422 330" fill="none" stroke="#1e1b4b" stroke-width="24" stroke-linecap="round"/>
  <rect x="140" y="296" width="70" height="136" rx="32" fill="#4f46e5"/>
  <rect x="390" y="296" width="70" height="136" rx="32" fill="#4f46e5"/>
  <rect x="124" y="318" width="34" height="92" rx="17" fill="#1e1b4b"/>
  <rect x="442" y="318" width="34" height="92" rx="17" fill="#1e1b4b"/>
  <rect x="158" y="330" width="18" height="68" rx="9" fill="#818cf8"/>
  <rect x="424" y="330" width="18" height="68" rx="9" fill="#818cf8"/>`;
}

function charger() {
  return `${shadow(300, 426, 110)}
  <rect x="262" y="196" width="14" height="40" rx="3" fill="#94a3b8"/>
  <rect x="324" y="196" width="14" height="40" rx="3" fill="#94a3b8"/>
  <rect x="225" y="232" width="150" height="190" rx="26" fill="#ffffff" stroke="#a5b4fc" stroke-width="3"/>
  <rect x="255" y="384" width="90" height="16" rx="8" fill="#1e1b4b"/>
  <path d="M310 268 L275 328 H298 L290 370 L328 304 H304 Z" fill="#4f46e5"/>`;
}

function powerBank() {
  return `${shadow(303, 404, 185)}
  <path d="M420 311 H452 Q478 311 478 337 V372" stroke="#f8fafc" stroke-width="10" fill="none" stroke-linecap="round"/>
  <rect x="470" y="370" width="16" height="32" rx="4" fill="#94a3b8"/>
  <rect x="120" y="226" width="300" height="170" rx="26" fill="#4f46e5"/>
  <rect x="136" y="242" width="268" height="138" rx="18" fill="#6366f1"/>
  <rect x="412" y="292" width="8" height="38" rx="4" fill="#1e1b4b"/>
  <path d="M279 262 L243 318 H265 L257 362 L297 304 H275 Z" fill="#e0e7ff"/>
  <circle cx="170" cy="360" r="6" fill="#e0e7ff"/>
  <circle cx="192" cy="360" r="6" fill="#e0e7ff"/>
  <circle cx="214" cy="360" r="6" fill="#e0e7ff"/>
  <circle cx="236" cy="360" r="6" fill="#4338ca"/>`;
}

function tshirt() {
  return `${shadow(300, 446, 140)}
  <path d="M200 190 L250 165 Q300 200 350 165 L400 190 L450 250 L405 280 L385 255 L385 440 L215 440 L215 255 L195 280 L150 250 Z" fill="#be123c"/>
  <path d="M250 165 Q300 208 350 165 L350 177 Q300 222 250 177 Z" fill="#9f1239"/>
  <circle cx="300" cy="320" r="34" fill="#fb7185"/>
  <circle cx="300" cy="320" r="16" fill="#be123c"/>`;
}

function jeans() {
  return `${shadow(300, 452, 120)}
  <path d="M222 156 L378 156 L404 446 L318 446 L300 288 L282 446 L196 446 Z" fill="#2563eb"/>
  <path d="M222 156 L378 156 L380 190 L220 190 Z" fill="#1e3a8a"/>
  <path d="M300 190 V288" stroke="#93c5fd" stroke-width="3" stroke-dasharray="8 6" fill="none"/>
  <path d="M232 204 Q250 252 290 234" stroke="#93c5fd" stroke-width="3" stroke-dasharray="8 6" fill="none"/>
  <path d="M368 204 Q350 252 310 234" stroke="#93c5fd" stroke-width="3" stroke-dasharray="8 6" fill="none"/>
  <path d="M199 432 H284 M316 432 H402" stroke="#93c5fd" stroke-width="3" stroke-dasharray="8 6" fill="none"/>
  <circle cx="300" cy="174" r="7" fill="#fbbf24"/>`;
}

function runningShoe() {
  return `${shadow(310, 418, 205)}
  <path d="M130 372 L126 292 Q126 262 150 258 L222 248 Q250 246 266 226 L292 204 Q300 198 310 204 L372 244 Q410 270 452 290 L482 304 Q506 316 506 344 L506 372 Z" fill="#0f172a"/>
  <path d="M180 350 Q290 342 400 300" stroke="#fb7185" stroke-width="12" fill="none" stroke-linecap="round"/>
  <path d="M304 211 L295 229 M324 221 L315 239 M344 230 L335 248 M364 240 L355 258" stroke="#ffffff" stroke-width="6" stroke-linecap="round" fill="none"/>
  <path d="M118 372 H512 V390 Q512 410 490 410 H140 Q118 410 118 390 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/>
  <rect x="126" y="388" width="380" height="8" fill="#fb7185"/>`;
}

function webBook() {
  return `${shadow(310, 458, 120)}
  <rect x="200" y="158" width="222" height="284" rx="6" fill="#f1f5f9"/>
  <rect x="188" y="150" width="224" height="300" rx="10" fill="#1e3a8a"/>
  <rect x="188" y="150" width="26" height="300" rx="10" fill="#172554"/>
  <path d="M281 262 L253 290 L281 318 M345 262 L373 290 L345 318 M325 258 L301 322" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <rect x="240" y="372" width="140" height="10" rx="5" fill="#93c5fd"/>
  <rect x="240" y="394" width="90" height="10" rx="5" fill="#60a5fa"/>`;
}

function financeBook() {
  return `${shadow(310, 458, 120)}
  <rect x="200" y="158" width="222" height="284" rx="6" fill="#f1f5f9"/>
  <rect x="188" y="150" width="224" height="300" rx="10" fill="#065f46"/>
  <rect x="188" y="150" width="26" height="300" rx="10" fill="#064e3b"/>
  <circle cx="313" cy="278" r="56" fill="#fbbf24" stroke="#f59e0b" stroke-width="6"/>
  <path d="M286 300 L306 276 L320 288 L342 258" stroke="#92400e" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M326 256 H344 V274" stroke="#92400e" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <rect x="240" y="372" width="140" height="10" rx="5" fill="#6ee7b7"/>
  <rect x="240" y="394" width="90" height="10" rx="5" fill="#34d399"/>`;
}

function notebook(x, y, color, rotation) {
  const rings = [0, 1, 2, 3, 4, 5]
    .map((i) => `<circle cx="${x + 12}" cy="${y + 24 + i * 29}" r="5" fill="#e5e7eb"/>`)
    .join('');
  return `<g transform="rotate(${rotation} ${x + 65} ${y + 210})">
    <rect x="${x}" y="${y}" width="130" height="210" rx="8" fill="${color}"/>
    <rect x="${x + 100}" y="${y}" width="8" height="210" fill="#000000" opacity="0.22"/>
    <rect x="${x + 32}" y="${y + 40}" width="62" height="46" rx="6" fill="#f8fafc" opacity="0.92"/>
    <rect x="${x + 42}" y="${y + 54}" width="42" height="6" rx="3" fill="#94a3b8"/>
    <rect x="${x + 42}" y="${y + 68}" width="28" height="6" rx="3" fill="#cbd5e1"/>
    ${rings}
  </g>`;
}

function notebooks() {
  return `${shadow(300, 424, 190)}
  ${notebook(150, 214, '#1e3a8a', -9)}
  ${notebook(320, 214, '#14532d', 9)}
  ${notebook(235, 190, '#9f1239', 0)}`;
}

function waterBottle() {
  return `${shadow(300, 452, 90)}
  <rect x="262" y="140" width="76" height="40" rx="10" fill="#0f172a"/>
  <rect x="272" y="178" width="56" height="26" rx="6" fill="#134e4a"/>
  <path d="M250 204 H350 Q372 204 372 228 V424 Q372 448 348 448 H252 Q228 448 228 424 V228 Q228 204 250 204 Z" fill="#0f766e"/>
  <rect x="228" y="300" width="144" height="70" fill="#ccfbf1" opacity="0.92"/>
  <circle cx="300" cy="335" r="16" fill="#0f766e"/>
  <rect x="246" y="222" width="14" height="206" rx="7" fill="#ffffff" opacity="0.3"/>`;
}

function fryingPan() {
  return `<circle cx="248" cy="322" r="150" fill="#0f172a" opacity="0.12"/>
  <g transform="rotate(-18 380 300)">
    <rect x="378" y="283" width="150" height="34" rx="17" fill="#111827"/>
    <circle cx="506" cy="300" r="6" fill="#4b5563"/>
  </g>
  <circle cx="240" cy="300" r="150" fill="#1f2937"/>
  <circle cx="240" cy="300" r="124" fill="#374151"/>
  <circle cx="240" cy="300" r="96" fill="#4b5563" opacity="0.55"/>
  <path d="M160 226 A108 108 0 0 1 232 190" stroke="#ffffff" stroke-width="10" opacity="0.25" fill="none" stroke-linecap="round"/>`;
}

function mug(x, y, color) {
  return `<ellipse cx="${x + 50}" cy="${y + 96}" rx="62" ry="8" fill="#0f172a" opacity="0.12"/>
  <path d="M${x + 98} ${y + 22} h18 a22 22 0 0 1 0 44 h-18" stroke="${color}" stroke-width="12" fill="none"/>
  <rect x="${x}" y="${y}" width="100" height="90" rx="14" fill="${color}"/>
  <ellipse cx="${x + 50}" cy="${y}" rx="50" ry="12" fill="#ffffff" opacity="0.55"/>
  <ellipse cx="${x + 50}" cy="${y}" rx="40" ry="8" fill="#78350f"/>`;
}

function mugSet() {
  return `<g transform="translate(300 300) scale(1.2) translate(-311 -296)">
    ${mug(150, 176, '#0f766e')}
    ${mug(330, 176, '#be123c')}
    ${mug(150, 326, '#1d4ed8')}
    ${mug(330, 326, '#d97706')}
  </g>`;
}

// The names must match the product names in the database exactly.
const PRODUCTS = [
  { name: 'Wireless Bluetooth Headphones', file: 'wireless-bluetooth-headphones', theme: 'electronics', art: headphones },
  { name: 'Fast Charger 20W', file: 'fast-charger-20w', theme: 'electronics', art: charger },
  { name: 'Portable Power Bank 10000mAh', file: 'portable-power-bank', theme: 'electronics', art: powerBank },
  { name: 'Classic Cotton T-Shirt', file: 'classic-cotton-t-shirt', theme: 'clothing', art: tshirt },
  { name: 'Slim Fit Denim Jeans', file: 'slim-fit-denim-jeans', theme: 'clothing', art: jeans },
  { name: 'Lightweight Running Shoes', file: 'lightweight-running-shoes', theme: 'clothing', art: runningShoe },
  { name: 'Web Development Starter Guide', file: 'web-development-starter-guide', theme: 'books', art: webBook },
  { name: 'Personal Finance Basics', file: 'personal-finance-basics', theme: 'books', art: financeBook },
  { name: 'A5 Notebook Set (3 Pack)', file: 'a5-notebook-set', theme: 'books', art: notebooks },
  { name: 'Stainless Steel Water Bottle', file: 'stainless-steel-water-bottle', theme: 'home', art: waterBottle },
  { name: 'Non-Stick Frying Pan 28cm', file: 'non-stick-frying-pan', theme: 'home', art: fryingPan },
  { name: 'Ceramic Coffee Mug Set (4 Pack)', file: 'ceramic-coffee-mug-set', theme: 'home', art: mugSet },
];

function writeFiles() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const product of PRODUCTS) {
    fs.writeFileSync(path.join(OUT_DIR, `${product.file}.svg`), frame(product.theme, product.art()));
  }
  console.log(`Created ${PRODUCTS.length} image files in ${OUT_DIR}`);
}

async function updateDatabase(force) {
  const pool = require('../config/db'); // loaded only when needed
  let updated = 0;

  for (const product of PRODUCTS) {
    const onlyEmpty = force ? '' : "AND (image_url IS NULL OR image_url = '')";
    const result = await pool.query(
      `UPDATE products SET image_url = $1 WHERE name = $2 ${onlyEmpty}`,
      [`/images/products/${product.file}.svg`, product.name]
    );
    updated += result.rowCount;
  }

  await pool.end(); // close the database connection so the script can exit
  console.log(`Updated ${updated} product(s) in the database.`);
  if (updated === 0) console.log('Nothing changed. Use --force to replace images that are already set.');
}

async function main() {
  writeFiles();
  if (process.argv.includes('--files-only')) return;
  await updateDatabase(process.argv.includes('--force'));
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});