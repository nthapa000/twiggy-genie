// Export a laid-out diagram as a real .excalidraw file, so it can be opened and edited on excalidraw.com.
import { FONT, INK, MUTED, KINDS } from './style.mjs';
import { blockWidth, lineHeight } from './text.mjs';
import { seedOf } from './svg.mjs';

const EXCALIFONT = 5;
const LINE_HEIGHT = 1.25;

// Whole scene: every element plus the minimal app state Excalidraw needs.
export function toExcalidraw(model) {
  const elements = [];
  elements.push(...headerElements(model.header));
  for (const group of model.groups) elements.push(...groupElements(group));
  const shapes = new Map();
  for (const node of model.nodes) {
    const [shape, ...texts] = nodeElements(node);
    shapes.set(node.id, shape);
    elements.push(shape, ...texts);
  }
  for (const edge of model.edges) elements.push(...edgeElements(edge, shapes));
  if (model.legend) elements.push(...legendElements(model.legend));
  return {
    type: 'excalidraw',
    version: 2,
    source: 'twiggy-genie-architecture-diagram',
    elements,
    appState: { viewBackgroundColor: '#ffffff', gridSize: null },
    files: {},
  };
}

// Fields every Excalidraw element has; seeds come from the id so files stay the same between runs.
function base(id, type, box, extra = {}) {
  return {
    id, type,
    x: round(box.x), y: round(box.y), width: round(box.width), height: round(box.height),
    angle: 0, strokeColor: INK, backgroundColor: 'transparent', fillStyle: 'solid',
    strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100,
    groupIds: [], frameId: null, roundness: null,
    seed: seedOf(id), version: 1, versionNonce: seedOf(`${id}:nonce`),
    isDeleted: false, boundElements: null, updated: 1, link: null, locked: false,
    ...extra,
  };
}

// A text element; containerId binds it to a shape or an arrow.
function text(id, lines, x, y, size, options = {}) {
  const width = blockWidth(lines, size);
  const height = lines.length * size * LINE_HEIGHT;
  const align = options.align ?? 'left';
  const left = align === 'center' ? x - width / 2 : x;
  const joined = lines.join('\n');
  return base(id, 'text', { x: left, y, width, height }, {
    strokeColor: options.color ?? INK, strokeWidth: 1,
    groupIds: options.groupIds ?? [],
    fontSize: size, fontFamily: EXCALIFONT, text: joined, originalText: joined,
    textAlign: align, verticalAlign: options.containerId ? 'middle' : 'top',
    containerId: options.containerId ?? null, autoResize: true, lineHeight: LINE_HEIGHT,
  });
}

// Title and subtitle as free text.
function headerElements(header) {
  const out = [text('title', header.titleLines, header.x, header.titleTop, FONT.title)];
  if (header.subtitleLines.length) {
    out.push(text('subtitle', header.subtitleLines, header.x, header.subtitleTop, FONT.subtitle, { color: MUTED }));
  }
  return out;
}

// Group: dashed rounded rectangle and its label, grouped so they move together.
function groupElements(group) {
  const key = `group-${seedOf(group.label)}`;
  const rect = base(key, 'rectangle', group, {
    strokeColor: group.color.stroke, backgroundColor: group.color.bg, strokeStyle: 'dashed',
    strokeWidth: 1, roundness: { type: 3 }, groupIds: [key],
  });
  const label = text(`${key}-label`, group.labelLines, group.x + 14, group.y + 8, FONT.group, { color: group.color.stroke, groupIds: [key] });
  return [rect, label];
}

// Node shape, its label bound inside it, and the sub text grouped with it.
function nodeElements(node) {
  const type = { rect: 'rectangle', ellipse: 'ellipse', diamond: 'diamond' }[node.style.shape];
  const shapeId = `node-${node.id}`;
  const groupIds = node.subLines.length ? [`${shapeId}-group`] : [];
  const shape = base(shapeId, type, node, {
    strokeColor: node.style.stroke ?? INK, backgroundColor: node.style.bg,
    strokeStyle: node.planned ? 'dashed' : 'solid',
    roundness: node.style.round ? { type: 3 } : (type === 'rectangle' ? null : { type: 2 }),
    groupIds, boundElements: [],
  });
  const labelHeight = node.labelLines.length * lineHeight(node.labelSize);
  const subHeight = node.subLines.length ? 6 + node.subLines.length * lineHeight(FONT.sub) : 0;
  const top = node.y + (node.height - labelHeight - subHeight) / 2;
  const centerX = node.align === 'left' ? node.x + 14 : node.x + node.width / 2;
  const label = text(`${shapeId}-label`, node.labelLines, centerX, top, node.labelSize, {
    align: node.align, containerId: shapeId, groupIds,
  });
  shape.boundElements.push({ id: label.id, type: 'text' });
  if (!node.subLines.length) return [shape, label];
  const sub = text(`${shapeId}-sub`, node.subLines, centerX, top + labelHeight + 6, FONT.sub, {
    align: node.align, color: MUTED, groupIds,
  });
  return [shape, label, sub];
}

// Arrow with points relative to its start, bound to both shapes, plus its label.
function edgeElements(edge, shapes) {
  const id = `edge-${edge.index}-${edge.from}-${edge.to}`;
  const [first] = edge.points;
  const points = edge.points.map((p) => [round(p.x - first.x), round(p.y - first.y)]);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const box = { x: first.x, y: first.y, width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  const fromShape = shapes.get(edge.from);
  const toShape = shapes.get(edge.to);
  const arrow = base(id, 'arrow', box, {
    strokeStyle: edge.dashed ? 'dashed' : 'solid', points,
    startBinding: { elementId: fromShape.id, focus: 0, gap: 4 },
    endBinding: { elementId: toShape.id, focus: 0, gap: 6 },
    startArrowhead: edge.both ? 'arrow' : null, endArrowhead: 'arrow',
    lastCommittedPoint: null, elbowed: false, boundElements: [],
  });
  fromShape.boundElements.push({ id, type: 'arrow' });
  toShape.boundElements.push({ id, type: 'arrow' });
  if (!edge.label) return [arrow];
  const { lines, x, y, width } = edge.label;
  const label = text(`${id}-label`, lines, x + width / 2, y + 3, FONT.edge, { align: 'center', containerId: id });
  arrow.boundElements.push({ id: label.id, type: 'text' });
  return [arrow, label];
}

// Key: one small sample and one text per item, all grouped together.
function legendElements(legend) {
  const groupIds = ['legend'];
  const out = [text('legend-title', ['Key:'], legend.x, legend.y, FONT.legend, { color: MUTED, groupIds })];
  for (const item of legend.items) {
    const id = `legend-${item.kind}`;
    out.push(legendSample(id, item, groupIds));
    out.push(text(`${id}-text`, [item.text], item.x + 34, item.y, FONT.legend, { color: MUTED, groupIds }));
  }
  return out;
}

// A small shape (or dashed line) showing what a key item looks like.
function legendSample(id, item, groupIds) {
  const box = item.swatch;
  if (item.kind === 'dashed-edge') {
    return base(id, 'line', { ...box, y: box.y + box.height / 2, height: 0 }, {
      strokeStyle: 'dashed', points: [[0, 0], [round(box.width), 0]], groupIds,
      startBinding: null, endBinding: null, startArrowhead: null, endArrowhead: null, lastCommittedPoint: null,
    });
  }
  if (item.kind === 'planned') {
    return base(id, 'rectangle', box, { strokeStyle: 'dashed', backgroundColor: '#ffffff', groupIds });
  }
  const style = KINDS[item.kind];
  const type = { rect: 'rectangle', ellipse: 'ellipse', diamond: 'diamond' }[style.shape];
  return base(id, type, box, {
    backgroundColor: style.bg, strokeColor: style.stroke ?? INK,
    roundness: style.round ? { type: 3 } : null, groupIds,
  });
}

// Two decimals keep the file small and readable.
function round(value) {
  return Math.round(value * 100) / 100;
}
