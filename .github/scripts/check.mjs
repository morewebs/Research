// Repository checks that need no browser or network.
// Run from anywhere: node .github/scripts/check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const skipDirs = new Set(['.git', 'node_modules', '__pycache__']);
const errors = [];
const counts = { markdown: 0, json: 0, jsonl: 0, csv: 0, js: 0 };

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.github') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      out.push(...walk(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

const rel = (file) => path.relative(root, file).replace(/\\/g, '/');
const lineAt = (text, index) => text.slice(0, index).split('\n').length;

function stripMarkdownCode(text) {
  let inFence = false;
  let fenceChar = '';
  const withoutFences = text.split(/\r?\n/).map((line) => {
    const match = line.match(/^\s*(`{3,}|~{3,})/);
    if (match) {
      if (!inFence) {
        inFence = true;
        fenceChar = match[1][0];
      } else if (match[1][0] === fenceChar) {
        inFence = false;
      }
      return '';
    }
    return inFence ? '' : line;
  }).join('\n');
  return withoutFences.replace(/`+[^`\n]*`+/g, '');
}

function checkMarkdown(file) {
  counts.markdown++;
  const text = fs.readFileSync(file, 'utf8');
  const clean = stripMarkdownCode(text);
  const linkPattern = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;
  for (const match of clean.matchAll(linkPattern)) {
    let target = match[1];
    if (!target || target.startsWith('#') || target.startsWith('//')) continue;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) continue;
    target = target.split('#')[0].split('?')[0];
    if (!target) continue;
    let decoded;
    try {
      decoded = decodeURIComponent(target);
    } catch {
      errors.push(`${rel(file)}:${lineAt(clean, match.index)}: bad link encoding: ${target}`);
      continue;
    }
    const resolved = path.resolve(path.dirname(file), decoded);
    if (!fs.existsSync(resolved)) {
      errors.push(`${rel(file)}:${lineAt(clean, match.index)}: missing link target: ${target}`);
    }
  }
}

function checkJson(file) {
  counts.json++;
  try {
    JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${rel(file)}: invalid JSON: ${error.message}`);
  }
}

function checkJsonl(file) {
  counts.jsonl++;
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    try {
      JSON.parse(line);
    } catch (error) {
      errors.push(`${rel(file)}:${index + 1}: invalid JSONL: ${error.message}`);
    }
  });
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field.replace(/\r$/, ''));
      field = '';
      if (row.some((value) => value !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (quoted) throw new Error('unclosed quoted field');
  if (field !== '' || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    if (row.some((value) => value !== '')) rows.push(row);
  }
  return rows;
}

function checkCsv(file) {
  counts.csv++;
  let rows;
  try {
    rows = parseCsv(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${rel(file)}: invalid CSV: ${error.message}`);
    return;
  }
  if (rows.length === 0) return;
  const columns = rows[0].length;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length !== columns) {
      errors.push(`${rel(file)}:${i + 1}: expected ${columns} columns, found ${rows[i].length}`);
    }
  }
}

function checkJs(file) {
  counts.js++;
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    errors.push(`${rel(file)}: JavaScript syntax error:\n${(result.stderr || result.stdout).trim()}`);
  }
}

for (const file of walk(root)) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.md') checkMarkdown(file);
  else if (ext === '.json') checkJson(file);
  else if (ext === '.jsonl') checkJsonl(file);
  else if (ext === '.csv') checkCsv(file);
  else if (ext === '.js' || ext === '.mjs' || ext === '.cjs') checkJs(file);
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}

console.log(`OK: ${counts.markdown} Markdown, ${counts.json} JSON, ${counts.jsonl} JSONL, ${counts.csv} CSV, ${counts.js} JavaScript files checked.`);
