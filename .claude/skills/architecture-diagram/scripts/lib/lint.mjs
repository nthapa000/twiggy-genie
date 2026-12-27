// Readability checks on a laid-out diagram. Errors stop the render; warnings should be fixed.
import { KINDS, LIMITS } from './style.mjs';
import { measure } from './text.mjs';

const FILE_PATTERN = /^\d{2}-[a-z0-9-]+$/;
const TOUCH_TOLERANCE = 4;

// Run every check and return { errors, warnings } as plain sentences.
export function lintDiagram(model) {
  const { spec, nodes, groups, edges } = model;
  const errors = [...model.problems];
  const warnings = [];
  checkSpec(spec, errors, warnings);
  checkNodes(nodes, errors, warnings);
  checkEdges(edges, nodes, warnings);
  checkGroups(groups, nodes, warnings);
  return { errors, warnings };
}

// File name, ids, kinds and the size of the diagram.
function checkSpec(spec, errors, warnings) {
  if (!FILE_PATTERN.test(spec.file ?? '')) {
    errors.push(`file "${spec.file}" must look like "01-big-picture" (two digits, dash, lowercase words)`);
  }
  if (!spec.title) errors.push('diagram has no title');
  const seen = new Set();
  for (const node of spec.nodes ?? []) {
    if (!node.id) errors.push(`a node has no id (label "${node.label}")`);
    if (seen.has(node.id)) errors.push(`node id "${node.id}" is used twice`);
    seen.add(node.id);
    if (!KINDS[node.kind]) errors.push(`node "${node.id}" has unknown kind "${node.kind}" (use: ${Object.keys(KINDS).join(', ')})`);
    if (!Number.isInteger(node.row) || !Number.isInteger(node.col)) errors.push(`node "${node.id}" needs whole-number row and col`);
  }
  const count = (spec.nodes ?? []).filter((n) => n.kind !== 'note').length;
  if (count > LIMITS.nodesPerDiagram) {
    warnings.push(`${count} boxes is a lot for one picture (aim for ${LIMITS.nodesPerDiagram} or fewer): split it`);
  }
}

// Overlapping boxes are errors; long or too-wide text is a warning.
function checkNodes(nodes, errors, warnings) {
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      if (overlaps(nodes[i], nodes[j], 0)) errors.push(`boxes "${nodes[i].id}" and "${nodes[j].id}" overlap: move one`);
    }
  }
  for (const node of nodes) {
    const limit = node.kindName === 'note' ? LIMITS.subWords : LIMITS.labelWords;
    if (wordCount(node.label) > limit) warnings.push(`label of "${node.id}" has more than ${limit} words: shorten it or move detail to "sub"`);
    if (wordCount(node.sub) > LIMITS.subWords) warnings.push(`sub text of "${node.id}" has more than ${LIMITS.subWords} words`);
    const tooWide = [node.label, node.sub].join(' ').split(/\s+/)
      .find((word) => word && measure(word, node.labelSize) > node.innerWidth);
    if (tooWide) warnings.push(`word "${tooWide}" does not fit inside "${node.id}": widen the box (w or width) or break the word`);
  }
}

// Arrows should not run through boxes, and their labels should not sit on boxes or on each other.
function checkEdges(edges, nodes, warnings) {
  for (const edge of edges) {
    const name = `arrow ${edge.from} -> ${edge.to}`;
    if (wordCount(edge.label) > LIMITS.edgeLabelWords) warnings.push(`${name}: label has more than ${LIMITS.edgeLabelWords} words`);
    for (const node of nodes) {
      if (edge.label && overlaps(edge.label, node, TOUCH_TOLERANCE)) {
        warnings.push(`${name}: its label sits on box "${node.id}": shorten the label or leave more room`);
      }
      if (node.id === edge.from || node.id === edge.to) continue;
      if (pathHitsBox(edge.points, node)) warnings.push(`${name} runs through box "${node.id}": move a box, or set "sides" on the arrow`);
    }
  }
  const labelled = edges.filter((e) => e.label);
  for (let i = 0; i < labelled.length; i += 1) {
    for (let j = i + 1; j < labelled.length; j += 1) {
      if (overlaps(labelled[i].label, labelled[j].label, 0)) {
        warnings.push(`labels of arrows ${labelled[i].from} -> ${labelled[i].to} and ${labelled[j].from} -> ${labelled[j].to} overlap`);
      }
    }
  }
}

// A box inside a group it does not belong to, or two groups that cross, reads wrongly.
function checkGroups(groups, nodes, warnings) {
  for (const group of groups) {
    for (const node of nodes) {
      if (!group.members.includes(node.id) && overlaps(group, node, TOUCH_TOLERANCE)) {
        warnings.push(`box "${node.id}" sits inside group "${group.label}" but is not a member`);
      }
    }
  }
  for (let i = 0; i < groups.length; i += 1) {
    for (let j = i + 1; j < groups.length; j += 1) {
      const a = groups[i];
      const b = groups[j];
      if (overlaps(a, b, TOUCH_TOLERANCE) && !contains(a, b) && !contains(b, a)) {
        warnings.push(`groups "${a.label}" and "${b.label}" cross each other: one should hold the other, or neither`);
      }
    }
  }
}

// Number of words in a text (0 when empty).
function wordCount(text) {
  return String(text ?? '').split(/\s+/).filter(Boolean).length;
}

// True when two boxes overlap by more than the tolerance.
function overlaps(a, b, tolerance) {
  return a.x + tolerance < b.x + b.width && b.x + tolerance < a.x + a.width
    && a.y + tolerance < b.y + b.height && b.y + tolerance < a.y + a.height;
}

// True when box a fully holds box b.
function contains(a, b) {
  return a.x <= b.x && a.y <= b.y && a.x + a.width >= b.x + b.width && a.y + a.height >= b.y + b.height;
}

// True when any segment of a path enters a box (shrunk a little, so touching is fine).
function pathHitsBox(points, box) {
  const inner = { x: box.x + TOUCH_TOLERANCE, y: box.y + TOUCH_TOLERANCE, width: box.width - 2 * TOUCH_TOLERANCE, height: box.height - 2 * TOUCH_TOLERANCE };
  for (let i = 0; i < points.length - 1; i += 1) {
    if (segmentHitsBox(points[i], points[i + 1], inner)) return true;
  }
  return false;
}

// Liang-Barsky clipping: does the segment p-q pass through the box?
function segmentHitsBox(p, q, box) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const tests = [[-dx, p.x - box.x], [dx, box.x + box.width - p.x], [-dy, p.y - box.y], [dy, box.y + box.height - p.y]];
  let enter = 0;
  let leave = 1;
  for (const [direction, distance] of tests) {
    if (direction === 0) {
      if (distance < 0) return false;
      continue;
    }
    const t = distance / direction;
    if (direction < 0) enter = Math.max(enter, t);
    else leave = Math.min(leave, t);
    if (enter > leave) return false;
  }
  return true;
}
