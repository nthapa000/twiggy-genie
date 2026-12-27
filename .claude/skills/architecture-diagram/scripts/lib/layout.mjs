// Turn one diagram spec into a drawing model: exact positions of boxes, texts, groups and arrows.
import { GRID, FONT, KINDS, GROUP_COLORS, LIMITS } from './style.mjs';
import { wrap, lineHeight, blockWidth } from './text.mjs';

// How much of a shape's width can hold text, and how much taller than the text it must be.
const SHAPE_FIT = {
  rect: { widthShare: 1, widthPad: 28, heightFactor: 1, heightPad: 30 },
  ellipse: { widthShare: 0.7, widthPad: 0, heightFactor: 1.42, heightPad: 24 },
  diamond: { widthShare: 0.5, widthPad: 0, heightFactor: 2, heightPad: 20 },
};
const SUB_GAP = 6;
const GROUP_PAD = 22;
const ARROW_GAP = { start: 4, end: 6 };

// Build the full model for one diagram; reference problems are collected, not thrown.
export function layoutDiagram(spec) {
  const problems = [];
  const header = layoutHeader(spec);
  const top = header.bottom + 24;
  const nodes = placeRows((spec.nodes ?? []).map(sizeNode), top);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const groups = layoutGroups(spec.groups ?? [], byId, problems);
  const edges = layoutEdges(spec.edges ?? [], byId, problems);
  const contentBounds = boundsOf(header, nodes, groups, edges);
  const legend = spec.legend === false ? null : layoutLegend(nodes, edges, contentBounds);
  const bounds = legend ? { maxX: Math.max(contentBounds.maxX, legend.maxX), maxY: legend.maxY } : contentBounds;
  return {
    spec, header, nodes, groups, edges, legend, problems,
    width: Math.ceil(bounds.maxX + GRID.margin),
    height: Math.ceil(bounds.maxY + GRID.margin),
  };
}

// Title and subtitle at the top left.
function layoutHeader(spec) {
  const titleLines = wrap(spec.title ?? '', FONT.title, 1500);
  const subtitleLines = spec.subtitle ? wrap(spec.subtitle, FONT.subtitle, 1300) : [];
  const titleTop = GRID.margin - 20;
  const subtitleTop = titleTop + titleLines.length * lineHeight(FONT.title) + 4;
  const bottom = subtitleTop + subtitleLines.length * lineHeight(FONT.subtitle);
  const width = Math.max(blockWidth(titleLines, FONT.title), blockWidth(subtitleLines, FONT.subtitle));
  return { x: GRID.margin, titleTop, titleLines, subtitleTop, subtitleLines, bottom, maxX: GRID.margin + width };
}

// Size one node and place it in its column; wrap its texts; the box grows taller if the text needs it.
function sizeNode(node) {
  const kindName = KINDS[node.kind] ? node.kind : 'service';
  const style = KINDS[kindName];
  const fit = SHAPE_FIT[style.shape];
  const span = node.w ?? 1;
  const rows = node.h ?? 1;
  const width = node.width ?? span * GRID.cellW - GRID.gapX;
  const x = GRID.margin + (node.col ?? 0) * GRID.cellW + (span * GRID.cellW - width) / 2;
  const labelSize = kindName === 'note' ? FONT.note : FONT.label;
  const innerWidth = width * fit.widthShare - fit.widthPad;
  const labelLines = wrap(node.label ?? node.id, labelSize, innerWidth);
  const subLines = node.sub ? wrap(node.sub, FONT.sub, innerWidth) : [];
  const textHeight = labelLines.length * lineHeight(labelSize)
    + (subLines.length ? SUB_GAP + subLines.length * lineHeight(FONT.sub) : 0);
  const needed = Math.ceil(textHeight * fit.heightFactor + fit.heightPad);
  const height = Math.max(rows * GRID.cellH - GRID.gapY, needed);
  return {
    ...node, row: node.row ?? 0, rows, kindName, style, x, width, height, innerWidth,
    labelLines, subLines, labelSize, textHeight,
    align: kindName === 'note' ? 'left' : 'center',
  };
}

// Rows grow to fit their tallest box, so tall boxes push later rows down instead of overlapping.
// Boxes are centred in their row, which keeps arrows between boxes of one row straight.
function placeRows(nodes, top) {
  const lastRow = Math.max(0, ...nodes.map((n) => n.row + n.rows - 1));
  const rowHeights = Array(lastRow + 1).fill(GRID.cellH);
  for (const node of nodes.filter((n) => n.rows === 1)) {
    rowHeights[node.row] = Math.max(rowHeights[node.row], node.height + GRID.gapY);
  }
  for (const node of nodes.filter((n) => n.rows > 1)) {
    const spanned = sum(rowHeights.slice(node.row, node.row + node.rows));
    const lastSpanned = node.row + node.rows - 1;
    rowHeights[lastSpanned] += Math.max(0, node.height + GRID.gapY - spanned);
  }
  return nodes.map((node) => {
    const rowTop = top + sum(rowHeights.slice(0, node.row));
    const space = sum(rowHeights.slice(node.row, node.row + node.rows));
    if (node.rows > 1) return { ...node, y: rowTop + GRID.gapY / 2, height: space - GRID.gapY };
    return { ...node, y: rowTop + (space - node.height) / 2 };
  });
}

// Sum of a list of numbers.
function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

// Groups are drawn around their members; a group that contains another group also wraps it.
function layoutGroups(specGroups, byId, problems) {
  const colorNames = Object.keys(GROUP_COLORS);
  const ordered = specGroups.map((group, index) => ({ ...group, index }))
    .sort((a, b) => (a.members?.length ?? 0) - (b.members?.length ?? 0));
  const done = [];
  for (const group of ordered) {
    const members = [];
    for (const id of group.members ?? []) {
      if (byId.has(id)) members.push(id);
      else problems.push(`group "${group.label}" names unknown node "${id}"`);
    }
    const boxes = members.map((id) => byId.get(id));
    const inner = done.filter((other) => other.members.length && other.members.every((id) => members.includes(id)));
    if (!boxes.length) continue;
    done.push(layoutGroup(group, members, [...boxes, ...inner], colorNames));
  }
  return done.sort((a, b) => a.index - b.index);
}

// Bounding box of the member boxes plus padding and room for the group label.
function layoutGroup(group, members, boxes, colorNames) {
  const labelHeight = lineHeight(FONT.group) + 6;
  const minX = Math.min(...boxes.map((b) => b.x)) - GROUP_PAD;
  const minY = Math.min(...boxes.map((b) => b.y)) - GROUP_PAD - labelHeight;
  const maxX = Math.max(...boxes.map((b) => b.x + b.width)) + GROUP_PAD;
  const maxY = Math.max(...boxes.map((b) => b.y + b.height)) + GROUP_PAD;
  const color = GROUP_COLORS[group.color] ?? GROUP_COLORS[colorNames[group.index % colorNames.length]];
  const labelLines = wrap(group.label ?? '', FONT.group, maxX - minX - 28);
  return { ...group, members, color, labelLines, x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

// Route every arrow: choose sides, spread arrows that share a side, then build the path.
function layoutEdges(specEdges, byId, problems) {
  const edges = specEdges.map((edge, index) => prepareEdge(edge, index, byId, problems)).filter(Boolean);
  assignSlots(edges);
  return edges.map((edge) => {
    const start = anchor(edge.fromNode, edge.fromSide, edge.fromSlot);
    const end = anchor(edge.toNode, edge.toSide, edge.toSlot);
    const points = trimEnds(route(start, edge.fromSide, end, edge.toSide, edge.route));
    return { ...edge, points, label: layoutEdgeLabel(edge, points) };
  });
}

// Resolve the two end nodes and the sides the arrow leaves from and arrives at.
function prepareEdge(edge, index, byId, problems) {
  const fromNode = byId.get(edge.from);
  const toNode = byId.get(edge.to);
  if (!fromNode || !toNode) {
    problems.push(`edge ${index + 1} (${edge.from} -> ${edge.to}) names an unknown node`);
    return null;
  }
  const [fromSide, toSide] = edge.sides ?? autoSides(fromNode, toNode);
  return { ...edge, index, fromNode, toNode, fromSide, toSide };
}

// Horizontal sides when the boxes share a row band, vertical sides otherwise.
// Diagonal neighbours also go vertical: the arrow then runs along the empty gap between rows.
function autoSides(a, b) {
  const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
  if (gapY <= 0) {
    return b.x > a.x ? ['right', 'left'] : ['left', 'right'];
  }
  return b.y > a.y ? ['bottom', 'top'] : ['top', 'bottom'];
}

// When several arrows use the same side of a box, give each its own spot along that side.
function assignSlots(edges) {
  const slots = new Map();
  const add = (node, side, edge, end, other) => {
    const key = `${node.id}:${side}`;
    if (!slots.has(key)) slots.set(key, []);
    slots.get(key).push({ edge, end, along: isHorizontal(side) ? centerOf(other).y : centerOf(other).x });
  };
  for (const edge of edges) {
    add(edge.fromNode, edge.fromSide, edge, 'fromSlot', edge.toNode);
    add(edge.toNode, edge.toSide, edge, 'toSlot', edge.fromNode);
  }
  for (const entries of slots.values()) {
    entries.sort((p, q) => p.along - q.along || p.edge.index - q.edge.index);
    entries.forEach((entry, i) => { entry.edge[entry.end] = { index: i, count: entries.length }; });
  }
}

// Left and right are horizontal sides (arrows leave sideways).
function isHorizontal(side) {
  return side === 'left' || side === 'right';
}

// Centre point of a box.
function centerOf(box) {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

// Point on a node's border for a side and a slot; ellipses and diamonds keep arrows near the middle.
function anchor(node, side, slot) {
  const round = node.style.shape !== 'rect';
  const share = slot.count === 1 ? 0.5 : (round ? 0.38 + 0.24 * slot.index / (slot.count - 1) : 0.2 + 0.6 * (slot.index + 1) / (slot.count + 1));
  const c = centerOf(node);
  const rx = node.width / 2;
  const ry = node.height / 2;
  const offset = isHorizontal(side) ? (share - 0.5) * node.height : (share - 0.5) * node.width;
  const across = edgeDepth(node.style.shape, isHorizontal(side) ? offset / ry : offset / rx);
  if (side === 'right') return { x: c.x + rx * across, y: c.y + offset };
  if (side === 'left') return { x: c.x - rx * across, y: c.y + offset };
  if (side === 'bottom') return { x: c.x + offset, y: c.y + ry * across };
  return { x: c.x + offset, y: c.y - ry * across };
}

// How far the border is from the centre (as a share of the half-size) at a relative offset.
function edgeDepth(shape, relative) {
  if (shape === 'ellipse') return Math.sqrt(Math.max(0, 1 - relative * relative));
  if (shape === 'diamond') return 1 - Math.abs(relative);
  return 1;
}

// Straight line, one corner, or an elbow with two corners, depending on the sides used.
function route(start, fromSide, end, toSide, mode) {
  if (mode === 'straight') return [start, end];
  const fromH = isHorizontal(fromSide);
  const toH = isHorizontal(toSide);
  if (fromH && toH) {
    if (Math.abs(start.y - end.y) < 3) return [start, { x: end.x, y: start.y }];
    const midX = (start.x + end.x) / 2;
    return [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
  }
  if (!fromH && !toH) {
    if (Math.abs(start.x - end.x) < 3) return [start, { x: start.x, y: end.y }];
    const midY = (start.y + end.y) / 2;
    return [start, { x: start.x, y: midY }, { x: end.x, y: midY }, end];
  }
  return fromH ? [start, { x: end.x, y: start.y }, end] : [start, { x: start.x, y: end.y }, end];
}

// Pull both ends slightly off the box borders so arrowheads do not sit on the outline.
function trimEnds(points) {
  const moved = points.map((p) => ({ ...p }));
  nudge(moved[0], moved[1], ARROW_GAP.start);
  nudge(moved[moved.length - 1], moved[moved.length - 2], ARROW_GAP.end);
  return moved;
}

// Move point p towards point q by a distance.
function nudge(p, q, distance) {
  const length = Math.hypot(q.x - p.x, q.y - p.y);
  if (length <= distance * 2) return;
  p.x += ((q.x - p.x) / length) * distance;
  p.y += ((q.y - p.y) / length) * distance;
}

// The label sits in the middle of the arrow's longest segment, on a white patch.
// On a sideways segment it wraps to fit the gap, so it does not cover the boxes at either end.
function layoutEdgeLabel(edge, points) {
  if (!edge.label) return null;
  let best = { length: -1 };
  for (let i = 0; i < points.length - 1; i += 1) {
    const length = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    if (length > best.length) best = { length, a: points[i], b: points[i + 1] };
  }
  const sideways = Math.abs(best.b.y - best.a.y) < 3;
  const maxWidth = sideways ? Math.min(LIMITS.edgeLabelWidth, Math.max(60, best.length - 30)) : LIMITS.edgeLabelWidth;
  const lines = wrap(edge.label, FONT.edge, maxWidth);
  const width = blockWidth(lines, FONT.edge) + 14;
  const height = lines.length * lineHeight(FONT.edge) + 6;
  const cx = (best.a.x + best.b.x) / 2;
  const cy = (best.a.y + best.b.y) / 2;
  return { lines, x: cx - width / 2, y: cy - height / 2, width, height };
}

// Key at the bottom: only the kinds and line styles this diagram uses.
function layoutLegend(nodes, edges, bounds) {
  const items = [];
  for (const [name, style] of Object.entries(KINDS)) {
    if (style.legend && nodes.some((n) => n.kindName === name)) items.push({ kind: name, text: style.legend });
  }
  if (nodes.some((n) => n.planned)) items.push({ kind: 'planned', text: 'Dashed border: planned, not built yet' });
  if (edges.some((e) => e.dashed)) items.push({ kind: 'dashed-edge', text: 'Dashed arrow: in the background or later' });
  if (!items.length) return null;
  return placeLegendItems(items, bounds);
}

// Lay the key items left to right, wrapping to a new row when the line gets too wide.
function placeLegendItems(items, bounds) {
  const rowHeight = lineHeight(FONT.legend) + 10;
  const maxRowX = Math.max(bounds.maxX, 900);
  const top = bounds.maxY + 34;
  let x = GRID.margin + blockWidth(['Key:'], FONT.legend) + 14;
  let y = top;
  let maxX = x;
  for (const item of items) {
    const itemWidth = 34 + blockWidth([item.text], FONT.legend);
    if (x + itemWidth > maxRowX && x > GRID.margin + 80) {
      x = GRID.margin + blockWidth(['Key:'], FONT.legend) + 14;
      y += rowHeight;
    }
    Object.assign(item, { x, y, swatch: { x, y: y + 2, width: 26, height: rowHeight - 14 } });
    x += itemWidth + 26;
    maxX = Math.max(maxX, x);
  }
  return { x: GRID.margin, y: top, items, rowHeight, maxX, maxY: y + rowHeight };
}

// Right and bottom edges of everything drawn so far.
function boundsOf(header, nodes, groups, edges) {
  const xs = [header.maxX];
  const ys = [header.bottom];
  for (const box of [...nodes, ...groups]) {
    xs.push(box.x + box.width);
    ys.push(box.y + box.height);
  }
  for (const edge of edges) {
    edge.points.forEach((p) => { xs.push(p.x); ys.push(p.y); });
    if (edge.label) {
      xs.push(edge.label.x + edge.label.width);
      ys.push(edge.label.y + edge.label.height);
    }
  }
  return { maxX: Math.max(...xs), maxY: Math.max(...ys) };
}
