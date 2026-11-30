/* Generates 3 SVG illustrations per product into client/public/products. Run: npm run images */
const fs = require('fs');
const path = require('path');
const { categories, products, slugOf } = require('./data');

const OUT = path.join(__dirname, '..', '..', 'client', 'public', 'products');
const palette = Object.fromEntries(categories.map((c) => [c.name, c.palette]));

// Each glyph draws in a 600x600 box using (main, dark, light) colours.
const G = {
  headphones: (m, d, l) => `<path d="M170 340 A130 160 0 0 1 430 340" fill="none" stroke="${d}" stroke-width="24" stroke-linecap="round"/><rect x="140" y="320" width="76" height="140" rx="34" fill="${m}"/><rect x="384" y="320" width="76" height="140" rx="34" fill="${m}"/><rect x="156" y="346" width="26" height="88" rx="13" fill="${l}" opacity=".5"/><rect x="418" y="346" width="26" height="88" rx="13" fill="${l}" opacity=".5"/>`,
  speaker: (m, d, l) => `<rect x="185" y="150" width="230" height="300" rx="52" fill="${m}"/><circle cx="300" cy="250" r="56" fill="${d}"/><circle cx="300" cy="250" r="26" fill="${l}" opacity=".55"/><circle cx="300" cy="372" r="36" fill="${d}"/><circle cx="300" cy="372" r="14" fill="${l}" opacity=".55"/><rect x="270" y="176" width="60" height="10" rx="5" fill="${l}" opacity=".7"/>`,
  keyboard: (m, d, l) => `<rect x="90" y="230" width="420" height="190" rx="26" fill="${d}"/>${[0, 1, 2].map((r) => Array.from({ length: 9 }, (_, c) => `<rect x="${112 + c * 42}" y="${252 + r * 46}" width="34" height="36" rx="8" fill="${r === 2 && c > 1 && c < 7 ? l : m}"/>`).join('')).join('')}`,
  watch: (m, d, l) => `<rect x="250" y="90" width="100" height="420" rx="36" fill="${d}"/><circle cx="300" cy="300" r="112" fill="${m}"/><circle cx="300" cy="300" r="92" fill="${l}"/><path d="M300 300 L300 236 M300 300 L346 322" stroke="${d}" stroke-width="12" stroke-linecap="round"/><circle cx="300" cy="300" r="9" fill="${m}"/><rect x="408" y="276" width="20" height="48" rx="8" fill="${d}"/>`,
  band: (m, d, l) => `<rect x="225" y="90" width="150" height="420" rx="75" fill="${d}"/><rect x="250" y="215" width="100" height="170" rx="30" fill="${m}"/><rect x="262" y="232" width="76" height="136" rx="20" fill="${l}"/><path d="M280 330 L295 300 L310 320 L322 280" fill="none" stroke="${d}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`,
  tshirt: (m, d, l) => `<path d="M205 140 L265 120 Q300 168 335 120 L395 140 L480 230 L425 285 L400 258 L400 470 L200 470 L200 258 L175 285 L120 230 Z" fill="${m}"/><path d="M265 120 Q300 168 335 120" fill="none" stroke="${d}" stroke-width="14" stroke-linecap="round"/><path d="M200 258 L200 470 M400 258 L400 470" stroke="${l}" stroke-width="4" opacity=".4"/>`,
  jacket: (m, d, l) => `<path d="M200 130 L262 112 Q300 150 338 112 L400 130 L488 250 L488 420 L430 420 L430 290 L400 270 L400 480 L200 480 L200 270 L170 290 L170 420 L112 420 L112 250 Z" fill="${m}"/><path d="M300 150 L300 480" stroke="${d}" stroke-width="8"/><rect x="222" y="330" width="58" height="52" rx="8" fill="none" stroke="${d}" stroke-width="6"/><rect x="320" y="330" width="58" height="52" rx="8" fill="none" stroke="${d}" stroke-width="6"/><circle cx="300" cy="228" r="9" fill="${l}"/><circle cx="300" cy="300" r="9" fill="${l}"/>`,
  shoe: (m, d, l) => `<path d="M100 400 L100 290 Q170 285 225 235 L280 270 Q340 300 420 325 Q510 345 515 400 Z" fill="${m}"/><rect x="90" y="396" width="440" height="46" rx="23" fill="${l}"/><path d="M225 235 L205 205 L250 195 L280 270 M250 270 L300 292 M270 300 L320 318" fill="none" stroke="${d}" stroke-width="10" stroke-linecap="round"/><path d="M100 345 Q200 360 300 340" fill="none" stroke="${d}" stroke-width="8" opacity=".5"/>`,
  mug: (m, d, l) => `<rect x="160" y="210" width="220" height="250" rx="34" fill="${m}"/><path d="M380 270 Q470 270 470 340 Q470 410 380 410" fill="none" stroke="${m}" stroke-width="30" stroke-linecap="round"/><rect x="160" y="210" width="220" height="40" rx="20" fill="${d}" opacity=".35"/><path d="M230 170 Q245 140 230 110 M290 170 Q305 140 290 110" fill="none" stroke="${d}" stroke-width="10" stroke-linecap="round" opacity=".5"/><rect x="190" y="300" width="160" height="14" rx="7" fill="${l}" opacity=".6"/>`,
  bottle: (m, d, l) => `<rect x="250" y="100" width="100" height="62" rx="16" fill="${d}"/><rect x="224" y="150" width="152" height="350" rx="58" fill="${m}"/><rect x="224" y="270" width="152" height="86" fill="${l}" opacity=".6"/><rect x="248" y="185" width="16" height="250" rx="8" fill="${l}" opacity=".45"/>`,
  lamp: (m, d, l) => `<path d="M230 130 L370 130 L420 290 L180 290 Z" fill="${m}"/><ellipse cx="300" cy="292" rx="120" ry="14" fill="${l}"/><rect x="291" y="296" width="18" height="150" rx="8" fill="${d}"/><rect x="200" y="446" width="200" height="30" rx="15" fill="${d}"/><circle cx="300" cy="215" r="34" fill="${l}" opacity=".7"/>`,
  mat: (m, d, l) => `<rect x="120" y="250" width="360" height="120" rx="60" fill="${m}"/><circle cx="180" cy="310" r="60" fill="${d}"/><circle cx="180" cy="310" r="38" fill="${m}"/><circle cx="180" cy="310" r="16" fill="${l}"/><path d="M260 270 L260 350 M310 270 L310 350 M360 270 L360 350 M410 270 L410 350" stroke="${l}" stroke-width="6" opacity=".45"/>`,
  dumbbell: (m, d, l) => `<rect x="90" y="230" width="62" height="140" rx="18" fill="${d}"/><rect x="150" y="205" width="56" height="190" rx="18" fill="${m}"/><rect x="206" y="285" width="188" height="30" rx="12" fill="${l}"/><rect x="394" y="205" width="56" height="190" rx="18" fill="${m}"/><rect x="448" y="230" width="62" height="140" rx="18" fill="${d}"/>`,
  serum: (m, d, l) => `<ellipse cx="300" cy="150" rx="40" ry="56" fill="${d}"/><rect x="268" y="190" width="64" height="66" rx="12" fill="${l}"/><rect x="210" y="250" width="180" height="250" rx="42" fill="${m}"/><rect x="236" y="320" width="128" height="100" rx="12" fill="${l}" opacity=".85"/><rect x="256" y="346" width="88" height="10" rx="5" fill="${d}"/><rect x="256" y="372" width="60" height="10" rx="5" fill="${d}" opacity=".6"/>`,
  tube: (m, d, l) => `<path d="M200 130 L400 130 L372 440 L228 440 Z" fill="${m}"/><rect x="250" y="436" width="100" height="56" rx="12" fill="${d}"/><path d="M200 130 L400 130" stroke="${d}" stroke-width="16" stroke-linecap="round"/><rect x="238" y="230" width="124" height="100" rx="14" fill="${l}" opacity=".85"/><rect x="258" y="258" width="84" height="10" rx="5" fill="${d}"/>`,
  notebook: (m, d, l) => `<rect x="170" y="100" width="260" height="400" rx="22" fill="${m}"/><rect x="170" y="100" width="34" height="400" rx="14" fill="${d}"/><rect x="396" y="100" width="18" height="400" fill="${d}" opacity=".7"/><rect x="236" y="190" width="130" height="86" rx="10" fill="${l}"/><rect x="256" y="214" width="90" height="10" rx="5" fill="${d}"/><rect x="256" y="238" width="60" height="10" rx="5" fill="${d}" opacity=".6"/>`,
  pen: (m, d, l) => `<g transform="rotate(35 300 300)"><rect x="278" y="90" width="44" height="270" rx="16" fill="${m}"/><rect x="278" y="150" width="44" height="22" fill="${d}"/><path d="M280 360 L320 360 L312 420 L300 470 L288 420 Z" fill="${d}"/><path d="M300 400 L300 470" stroke="${l}" stroke-width="4"/><circle cx="300" cy="418" r="7" fill="${l}"/><rect x="316" y="100" width="6" height="200" rx="3" fill="${l}" opacity=".5"/></g>`,
  backpack: (m, d, l) => `<path d="M240 150 Q240 90 300 90 Q360 90 360 150" fill="none" stroke="${d}" stroke-width="22" stroke-linecap="round"/><rect x="180" y="140" width="240" height="350" rx="84" fill="${m}"/><rect x="214" y="330" width="172" height="130" rx="34" fill="${l}" opacity=".85"/><path d="M214 366 L386 366" stroke="${d}" stroke-width="8"/><rect x="284" y="352" width="32" height="26" rx="8" fill="${d}"/><path d="M236 240 L364 240" stroke="${d}" stroke-width="10" stroke-linecap="round" opacity=".6"/>`,
  duffel: (m, d, l) => `<path d="M230 260 Q300 140 370 260" fill="none" stroke="${d}" stroke-width="22" stroke-linecap="round"/><rect x="90" y="250" width="420" height="200" rx="92" fill="${m}"/><rect x="262" y="250" width="76" height="200" fill="${d}" opacity=".35"/><rect x="140" y="320" width="110" height="80" rx="20" fill="${l}" opacity=".8"/><path d="M110 340 L490 340" stroke="${d}" stroke-width="6" opacity=".5"/>`,
};

const variants = [
  (key, c, g) => `<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="600" height="600" fill="url(#b)"/><circle cx="300" cy="300" r="230" fill="${c[0]}" opacity=".12"/><ellipse cx="300" cy="520" rx="170" ry="16" fill="${c[1]}" opacity=".18"/>${g}`,
  (key, c, g) => `<rect width="600" height="600" fill="${c[1]}"/><circle cx="470" cy="130" r="170" fill="${c[0]}" opacity=".55"/><circle cx="90" cy="520" r="120" fill="${c[2]}" opacity=".12"/><g transform="translate(300 300) scale(1.22) rotate(-7) translate(-300 -300)">${g}</g>`,
  (key, c, g) => `<rect width="600" height="600" fill="${c[2]}"/><path d="M0 430 Q300 330 600 440 L600 600 L0 600 Z" fill="${c[0]}" opacity=".25"/><circle cx="120" cy="110" r="64" fill="${c[0]}" opacity=".3"/><g transform="translate(300 290) scale(.86) translate(-300 -300)">${g}</g>`,
];

fs.mkdirSync(OUT, { recursive: true });
let count = 0;
products.forEach((p) => {
  const c = palette[p.category];
  variants.forEach((v, i) => {
    const glyph = G[p.glyph](c[0], c[1], c[2]);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="${p.name.replace(/"/g, '')}">${v(p.glyph, c, glyph)}</svg>`;
    fs.writeFileSync(path.join(OUT, `${slugOf(p.name)}-${i + 1}.svg`), svg);
    count += 1;
  });
});
console.log(`Generated ${count} product images in ${OUT}`);
