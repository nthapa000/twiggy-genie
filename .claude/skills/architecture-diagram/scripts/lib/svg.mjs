// Draw a laid-out diagram as hand-drawn SVG (roughjs, the library Excalidraw uses) and turn it into a JPG.
import rough from 'roughjs';
import resvgPkg from '@resvg/resvg-js';
import jpeg from 'jpeg-js';
import { FONT, INK, MUTED, JPG, KINDS } from './style.mjs';
import { escapeXml, lineHeight, baselineOffset, currentFont, measure } from './text.mjs';

const { Resvg } = resvgPkg;
const generator = rough.generator();
const DASH = '8 10';
const ARROW = { length: 15, angle: (25 * Math.PI) / 180 };

// Full SVG document for one diagram model.
export function toSvg(model) {
  const parts = [];
  parts.push(`<rect x="0" y="0" width="${model.width}" height="${model.height}" fill="#ffffff"/>`);
  for (const group of model.groups) parts.push(drawGroup(group));
  for (const edge of model.edges) parts.push(drawEdgeLine(edge));
  for (const node of model.nodes) parts.push(drawNode(node));
  for (const group of model.groups) parts.push(drawGroupLabel(group));
  for (const edge of model.edges) parts.push(drawEdgeLabel(edge));
  parts.push(drawHeader(model.header));
  if (model.legend) parts.push(drawLegend(model.legend));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${model.width}" height="${model.height}" viewBox="0 0 ${model.width} ${model.height}">${parts.join('')}</svg>`;
}

// Rasterise the SVG at 2x with the diagram font and encode it as JPG bytes.
export function svgToJpg(svg) {
  const font = currentFont();
  const resvg = new Resvg(svg, {
    background: '#ffffff',
    fitTo: { mode: 'zoom', value: JPG.scale },
    font: { fontFiles: [font.file], loadSystemFonts: true, defaultFontFamily: font.family },
  });
  const image = resvg.render();
  const encoded = jpeg.encode({ data: image.pixels, width: image.width, height: image.height }, JPG.quality);
  return encoded.data;
}

// Stable seed from a string, so the same diagram always gets the same wobble.
export function seedOf(text) {
  let hash = 2166136261;
  for (const char of String(text)) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 2000000000 + 1;
}

// Turn a roughjs drawable into SVG path elements; dashed may be true or a custom dash pattern.
function pathsOf(drawable, dashed) {
  const dash = dashed ? ` stroke-dasharray="${dashed === true ? DASH : dashed}"` : '';
  return generator.toPaths(drawable).map((p) => {
    const isOutline = p.stroke !== 'none';
    return `<path d="${p.d}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}" fill="${p.fill ?? 'none'}"`
      + ` stroke-linecap="round" stroke-linejoin="round"${isOutline ? dash : ''}/>`;
  }).join('');
}

// Options shared by every rough shape.
function roughOptions(seed, stroke, fill, strokeWidth = 2) {
  return { seed, roughness: 1, stroke, strokeWidth, fill, fillStyle: 'solid', bowing: 1, preserveVertices: true };
}

// One node: shape by kind, dashed border when planned, then its text.
function drawNode(node) {
  const options = roughOptions(seedOf(node.id), node.style.stroke ?? INK, node.style.bg);
  let drawable;
  if (node.style.shape === 'ellipse') {
    drawable = generator.ellipse(node.x + node.width / 2, node.y + node.height / 2, node.width, node.height, options);
  } else if (node.style.shape === 'diamond') {
    const cx = node.x + node.width / 2;
    const cy = node.y + node.height / 2;
    drawable = generator.polygon([[cx, node.y], [node.x + node.width, cy], [cx, node.y + node.height], [node.x, cy]], options);
  } else if (node.style.round) {
    drawable = generator.path(roundedRectPath(node.x, node.y, node.width, node.height), options);
  } else {
    drawable = generator.rectangle(node.x, node.y, node.width, node.height, options);
  }
  return pathsOf(drawable, node.planned) + drawNodeText(node);
}

// Rounded rectangle path with Excalidraw's corner rule.
function roundedRectPath(x, y, w, h) {
  const side = Math.min(w, h);
  const r = side <= 128 ? side * 0.25 : 32;
  return `M ${x + r} ${y} L ${x + w - r} ${y} Q ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r}`
    + ` Q ${x + w} ${y + h} ${x + w - r} ${y + h} L ${x + r} ${y + h} Q ${x} ${y + h} ${x} ${y + h - r}`
    + ` L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y}`;
}

// Label and sub text, centred vertically in the box (notes are left aligned).
function drawNodeText(node) {
  const labelHeight = node.labelLines.length * lineHeight(node.labelSize);
  const subHeight = node.subLines.length * lineHeight(FONT.sub);
  const gap = node.subLines.length ? 6 : 0;
  let top = node.y + (node.height - (labelHeight + gap + subHeight)) / 2;
  const x = node.align === 'left' ? node.x + 14 : node.x + node.width / 2;
  const anchor = node.align === 'left' ? 'start' : 'middle';
  let out = textLines(node.labelLines, x, top, node.labelSize, INK, anchor);
  top += labelHeight + gap;
  out += textLines(node.subLines, x, top, FONT.sub, MUTED, anchor);
  return out;
}

// A block of text lines starting at the top y.
function textLines(lines, x, top, size, color, anchor = 'start') {
  const family = escapeXml(currentFont().family);
  return lines.map((line, i) => {
    const y = top + i * lineHeight(size) + baselineOffset(size);
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${family}" font-size="${size}" fill="${color}"`
      + ` text-anchor="${anchor}">${escapeXml(line)}</text>`;
  }).join('');
}

// Group container: light fill and a dashed coloured outline.
function drawGroup(group) {
  const options = roughOptions(seedOf(`group:${group.label}`), group.color.stroke, group.color.bg, 1.5);
  const shape = generator.path(roundedRectPath(group.x, group.y, group.width, group.height), options);
  return pathsOf(shape, true);
}

// Group label at the top left, drawn over arrows on a patch of the group colour so it stays readable.
function drawGroupLabel(group) {
  const width = Math.max(...group.labelLines.map((line) => measure(line, FONT.group))) + 12;
  const height = group.labelLines.length * lineHeight(FONT.group) + 4;
  const patch = `<rect x="${group.x + 8}" y="${group.y + 6}" width="${width}" height="${height}" rx="5" fill="${group.color.bg}"/>`;
  return patch + textLines(group.labelLines, group.x + 14, group.y + 8, FONT.group, group.color.stroke);
}

// Arrow line plus arrowheads (both ends when "both" is set).
function drawEdgeLine(edge) {
  const seed = seedOf(`edge:${edge.from}:${edge.to}:${edge.index}`);
  const line = generator.linearPath(edge.points.map((p) => [p.x, p.y]), roughOptions(seed, INK, undefined));
  let out = pathsOf(line, edge.dashed);
  out += arrowHead(edge.points[edge.points.length - 1], edge.points[edge.points.length - 2], seed + 1);
  if (edge.both) out += arrowHead(edge.points[0], edge.points[1], seed + 2);
  return out;
}

// Two short strokes at the tip, pointing back along the last segment.
function arrowHead(tip, from, seed) {
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
  const wing = (turn) => [tip.x - ARROW.length * Math.cos(angle + turn), tip.y - ARROW.length * Math.sin(angle + turn)];
  const head = generator.linearPath([wing(ARROW.angle), [tip.x, tip.y], wing(-ARROW.angle)], roughOptions(seed, INK, undefined));
  return pathsOf(head, false);
}

// Edge label on a white patch so the line does not run through the words.
function drawEdgeLabel(edge) {
  if (!edge.label) return '';
  const { x, y, width, height, lines } = edge.label;
  const patch = `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="6" fill="#ffffff" fill-opacity="0.92"/>`;
  return patch + textLines(lines, x + width / 2, y + 3, FONT.edge, INK, 'middle');
}

// Title and subtitle.
function drawHeader(header) {
  return textLines(header.titleLines, header.x, header.titleTop, FONT.title, INK)
    + textLines(header.subtitleLines, header.x, header.subtitleTop, FONT.subtitle, MUTED);
}

// Key: a small sample of each kind or line style, with its meaning.
function drawLegend(legend) {
  let out = textLines(['Key:'], legend.x, legend.y, FONT.legend, MUTED);
  for (const item of legend.items) {
    out += legendSwatch(item);
    out += textLines([item.text], item.x + 34, item.y, FONT.legend, MUTED);
  }
  return out;
}

// A mini shape for one key item.
function legendSwatch(item) {
  const { x, y, width, height } = item.swatch;
  const seed = seedOf(`legend:${item.kind}`);
  if (item.kind === 'dashed-edge') {
    return pathsOf(generator.line(x, y + height / 2, x + width, y + height / 2, roughOptions(seed, INK, undefined, 1.5)), '5 4');
  }
  if (item.kind === 'planned') {
    return pathsOf(generator.rectangle(x, y, width, height, roughOptions(seed, INK, '#ffffff', 1.5)), '4 3');
  }
  return drawNode({
    id: `legend:${item.kind}`, x, y, width, height, planned: false,
    style: KINDS[item.kind], labelLines: [], subLines: [], labelSize: FONT.legend, align: 'center',
  });
}
