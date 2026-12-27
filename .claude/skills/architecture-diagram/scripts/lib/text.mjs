// Font discovery, text measuring and word wrapping, using the same font the JPG is drawn with.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import resvgPkg from '@resvg/resvg-js';

const { Resvg } = resvgPkg;

// Handwriting-style fonts close to Excalidraw's look; the first file that exists wins.
// Set DIAGRAM_FONT_FILE and DIAGRAM_FONT_FAMILY to use another TTF or OTF font.
const FONT_CANDIDATES = [
  { file: process.env.DIAGRAM_FONT_FILE, family: process.env.DIAGRAM_FONT_FAMILY },
  { file: fileURLToPath(new URL('../fonts/Excalifont-Regular.ttf', import.meta.url)), family: 'Excalifont' },
  { file: 'C:/Windows/Fonts/segoepr.ttf', family: 'Segoe Print' },
  { file: 'C:/Windows/Fonts/comic.ttf', family: 'Comic Sans MS' },
  { file: '/System/Library/Fonts/Supplemental/Comic Sans MS.ttf', family: 'Comic Sans MS' },
  { file: '/usr/share/fonts/truetype/msttcorefonts/Comic_Sans_MS.ttf', family: 'Comic Sans MS' },
  { file: '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', family: 'DejaVu Sans' },
];

let activeFont = null;
let metrics = null;
const widthCache = new Map();

// Pick the first available font; stop with a clear message when none is found.
export function findFont() {
  const found = FONT_CANDIDATES.find((c) => c.file && c.family && fs.existsSync(c.file));
  if (!found) {
    throw new Error('No font found. Set DIAGRAM_FONT_FILE (path to a .ttf) and DIAGRAM_FONT_FAMILY.');
  }
  return found;
}

// Make a font the active one and measure its ascent and descent once.
export function useFont(font) {
  activeFont = font;
  widthCache.clear();
  const box = boxOf('Hg', 100);
  metrics = { ascent: (200 - box.y) / 100, descent: (box.y + box.height - 200) / 100 };
}

// The font currently used for measuring and drawing.
export function currentFont() {
  return activeFont;
}

// Escape text for use inside SVG markup.
export function escapeXml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Bounding box of one line of text, rendered by resvg with the active font (baseline at y=200).
function boxOf(text, size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="400">`
    + `<text x="10" y="200" font-family="${escapeXml(activeFont.family)}" font-size="${size}">${escapeXml(text)}</text></svg>`;
  const options = { font: { fontFiles: [activeFont.file], loadSystemFonts: false, defaultFontFamily: activeFont.family } };
  const box = new Resvg(svg, options).innerBBox();
  return box ?? { x: 0, y: 200, width: 0, height: 0 };
}

// Width in pixels of one line of text at a font size (cached).
export function measure(text, size) {
  const key = `${size}|${text}`;
  if (!widthCache.has(key)) {
    widthCache.set(key, text.trim() ? boxOf(text, size).width + 2 : 0);
  }
  return widthCache.get(key);
}

// Height of one line of text, with a little breathing room.
export function lineHeight(size) {
  return Math.ceil((metrics.ascent + metrics.descent) * size * 1.12);
}

// Distance from the top of a line box to the text baseline.
export function baselineOffset(size) {
  const glyphHeight = (metrics.ascent + metrics.descent) * size;
  return (lineHeight(size) - glyphHeight) / 2 + metrics.ascent * size;
}

// Greedy word wrap; explicit "\n" forces a break. A single word wider than maxWidth stays whole.
export function wrap(text, size, maxWidth) {
  const lines = [];
  for (const paragraph of String(text ?? '').split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && measure(candidate, size) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
  }
  return lines;
}

// Widest line of a block of lines.
export function blockWidth(lines, size) {
  return Math.max(0, ...lines.map((line) => measure(line, size)));
}
