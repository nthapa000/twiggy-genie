// CLI: render every diagram in a diagrams.json into NN-name.jpg and NN-name.excalidraw next to it.
// Usage: node render.mjs <path/to/diagrams.json> [--only NN-name] [--check]
import fs from 'node:fs';
import path from 'node:path';
import { findFont, useFont } from './lib/text.mjs';
import { layoutDiagram } from './lib/layout.mjs';
import { lintDiagram } from './lib/lint.mjs';
import { toSvg, svgToJpg } from './lib/svg.mjs';
import { toExcalidraw } from './lib/excalidraw.mjs';
import { JPG } from './lib/style.mjs';

// Read the command line: the spec path, an optional single diagram, and check-only mode.
function parseArgs(argv) {
  const args = { spec: null, only: null, check: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--only') args.only = argv[++i];
    else if (argv[i] === '--check') args.check = true;
    else args.spec = argv[i];
  }
  if (!args.spec) {
    console.error('Usage: node render.mjs <path/to/diagrams.json> [--only NN-name] [--check]');
    process.exit(2);
  }
  return args;
}

// Load the spec file and make sure it has a list of diagrams.
function loadSpec(specPath) {
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  if (!Array.isArray(spec.diagrams) || !spec.diagrams.length) {
    throw new Error(`${specPath}: "diagrams" must be a non-empty list`);
  }
  return spec;
}

// Image files from an older run whose diagram is no longer in the spec.
function staleFiles(folder, diagrams) {
  const wanted = new Set(diagrams.map((d) => d.file));
  return fs.readdirSync(folder)
    .filter((name) => /^\d{2}-.*\.(jpg|excalidraw)$/.test(name))
    .filter((name) => !wanted.has(name.replace(/\.(jpg|excalidraw)$/, '')));
}

// Lay out, lint and (unless --check) write one diagram; returns its errors and a summary line.
function renderOne(diagram, folder, check) {
  const model = layoutDiagram(diagram);
  const { errors, warnings } = lintDiagram(model);
  const size = `${model.width * JPG.scale}x${model.height * JPG.scale}px`;
  if (!errors.length && !check) {
    fs.writeFileSync(path.join(folder, `${diagram.file}.jpg`), svgToJpg(toSvg(model)));
    fs.writeFileSync(path.join(folder, `${diagram.file}.excalidraw`), `${JSON.stringify(toExcalidraw(model), null, 2)}\n`);
  }
  const status = errors.length ? 'FAILED' : (check ? 'checked' : 'written');
  console.log(`${status.padEnd(8)} ${diagram.file}  (${model.nodes.length} boxes, ${size})`);
  errors.forEach((e) => console.log(`  ERROR    ${e}`));
  warnings.forEach((w) => console.log(`  warning  ${w}`));
  return { errors: errors.length, warnings: warnings.length };
}

// Main: render the chosen diagrams, report problems, exit 1 when any diagram has errors.
function main() {
  const args = parseArgs(process.argv.slice(2));
  const folder = path.dirname(path.resolve(args.spec));
  const spec = loadSpec(args.spec);
  const font = findFont();
  useFont(font);
  console.log(`Font: ${font.family}  Folder: ${folder}`);
  const names = spec.diagrams.map((d) => d.file);
  const duplicates = names.filter((name, i) => names.indexOf(name) !== i);
  if (duplicates.length) {
    console.error(`ERROR: file names used twice: ${[...new Set(duplicates)].join(', ')}`);
    process.exit(1);
  }
  const chosen = spec.diagrams.filter((d) => !args.only || d.file === args.only);
  if (!chosen.length) throw new Error(`no diagram named "${args.only}"`);
  let totals = { errors: 0, warnings: 0 };
  for (const diagram of chosen) {
    const result = renderOne(diagram, folder, args.check);
    totals = { errors: totals.errors + result.errors, warnings: totals.warnings + result.warnings };
  }
  for (const name of staleFiles(folder, spec.diagrams)) {
    console.log(`  warning  old file not in diagrams.json: ${name} (delete it)`);
    totals.warnings += 1;
  }
  console.log(`Done: ${chosen.length} diagram(s), ${totals.errors} error(s), ${totals.warnings} warning(s).`);
  process.exit(totals.errors ? 1 : 0);
}

main();
