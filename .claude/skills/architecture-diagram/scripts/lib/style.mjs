// Visual constants shared by layout, SVG drawing and the Excalidraw export.
// Colours are Excalidraw's own palette so the JPG and the .excalidraw file look alike.

// Grid: every node sits in a cell; gaps leave room for arrows and labels.
export const GRID = { cellW: 320, cellH: 170, gapX: 110, gapY: 70, margin: 50 };

// Font sizes in pixels (before the JPG is scaled up).
export const FONT = { title: 30, subtitle: 17, label: 20, sub: 15, edge: 15, note: 16, group: 17, legend: 15 };

// Ink colours for strokes and text.
export const INK = '#1e1e1e';
export const MUTED = '#495057';

// Node kinds: shape, fill and the plain-English legend line.
export const KINDS = {
  service: { shape: 'rect', round: true, bg: '#a5d8ff', legend: 'Our code (service or module)' },
  ai: { shape: 'rect', round: true, bg: '#d0bfff', legend: 'AI model call' },
  job: { shape: 'rect', round: true, bg: '#ffd8a8', legend: 'Background job' },
  store: { shape: 'rect', round: true, bg: '#b2f2bb', legend: 'Data store' },
  data: { shape: 'rect', round: false, bg: '#ffffff', legend: 'Document, file or record' },
  external: { shape: 'rect', round: false, bg: '#e9ecef', legend: 'Outside service we use' },
  user: { shape: 'ellipse', round: false, bg: '#ffec99', legend: 'Person' },
  decision: { shape: 'diamond', round: false, bg: '#ffc9c9', legend: 'Check or decision' },
  note: { shape: 'rect', round: false, bg: '#fff3bf', stroke: '#f08c00', legend: null },
};

// Group (container) colours: dashed outline plus a very light fill.
export const GROUP_COLORS = {
  blue: { stroke: '#1971c2', bg: '#e7f5ff' },
  green: { stroke: '#2f9e44', bg: '#ebfbee' },
  orange: { stroke: '#e8590c', bg: '#fff4e6' },
  violet: { stroke: '#6741d9', bg: '#f3f0ff' },
  gray: { stroke: '#495057', bg: '#f8f9fa' },
  yellow: { stroke: '#f08c00', bg: '#fff9db' },
  red: { stroke: '#e03131', bg: '#fff5f5' },
};

// Readability limits checked by the linter (warnings, not errors).
export const LIMITS = { nodesPerDiagram: 14, labelWords: 6, subWords: 14, edgeLabelWords: 6, edgeLabelWidth: 190 };

// JPG output: 2x scale for sharp text, good quality, small files.
export const JPG = { scale: 2, quality: 88 };
