#!/usr/bin/env node
// Validates data/records.json against the rules in schema.json (dependency-free).
// Usage: node scripts/validate.mjs   (exit code 1 on any error)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(fs.readFileSync(path.join(root, 'schema.json'), 'utf8'));
const P = schema.items.properties;
const records = JSON.parse(fs.readFileSync(path.join(root, 'data/records.json'), 'utf8'));

const STATUS = P.status.enum, CATS = P.category.enum, KINDS = P.sources.items.properties.kind.enum;
const ALLOWED = new Set(Object.keys(P)), SRC_ALLOWED = new Set(Object.keys(P.sources.items.properties));
const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const errors = [], warnings = [];
const err = (id, m) => errors.push(`[${id}] ${m}`);

function validDate(s) {
  if (!DATE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (y < 2024 || y > 2030) return false;
  if (m !== undefined && (m < 1 || m > 12)) return false;
  if (d !== undefined) {
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return false;
  }
  return true;
}
function validUrl(u) {
  try { const x = new URL(u); return (x.protocol === 'https:' || x.protocol === 'http:') && !!x.hostname.includes('.') && !/\s/.test(u); }
  catch { return false; }
}

if (!Array.isArray(records)) { console.error('records.json must be an array'); process.exit(1); }
const ids = new Set();
records.forEach((r, i) => {
  const id = r.id || `#${i}`;
  for (const k of schema.items.required) if (r[k] === undefined || r[k] === '') err(id, `missing required field "${k}"`);
  for (const k of Object.keys(r)) if (!ALLOWED.has(k)) err(id, `unknown field "${k}"`);
  if (r.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.id)) err(id, 'id must be kebab-case');
  if (ids.has(r.id)) err(id, 'duplicate id'); ids.add(r.id);
  if (r.date && !validDate(r.date)) err(id, `invalid date "${r.date}"`);
  if (r.status && !STATUS.includes(r.status)) err(id, `invalid status "${r.status}" (allowed: ${STATUS.join(' | ')})`);
  if (r.category && !CATS.includes(r.category)) err(id, `invalid category "${r.category}"`);
  if (typeof r.summary === 'string' && (r.summary.length < 40 || r.summary.length > 1200)) err(id, 'summary must be 40-1200 chars');
  if (typeof r.title === 'string' && (r.title.length < 10 || r.title.length > 160)) err(id, 'title must be 10-160 chars');
  for (const k of ['people', 'organizations', 'tags']) if (r[k] !== undefined && (!Array.isArray(r[k]) || r[k].some(x => typeof x !== 'string' || !x.trim()))) err(id, `${k} must be an array of non-empty strings`);
  if (r.amount_usd !== undefined) {
    if (typeof r.amount_usd !== 'number' || r.amount_usd < 0) err(id, 'amount_usd must be a non-negative number');
    if (!r.amount_label) err(id, 'amount_usd requires amount_label describing what the sourced figure is');
  }
  if (!Array.isArray(r.sources) || r.sources.length < 1) err(id, 'at least one source is required');
  else r.sources.forEach((s, j) => {
    for (const k of ['outlet', 'title', 'url', 'kind']) if (!s[k]) err(id, `source ${j}: missing "${k}"`);
    for (const k of Object.keys(s)) if (!SRC_ALLOWED.has(k)) err(id, `source ${j}: unknown field "${k}"`);
    if (s.url && !validUrl(s.url)) err(id, `source ${j}: invalid URL "${s.url}"`);
    if (s.url && s.url.startsWith('http://')) warnings.push(`[${id}] source ${j} uses http:// (prefer https if available)`);
    if (s.kind && !KINDS.includes(s.kind)) err(id, `source ${j}: invalid kind "${s.kind}"`);
    if (s.date !== undefined && s.date !== null && !validDate(s.date)) err(id, `source ${j}: invalid date "${s.date}"`);
  });
  if (r.status === 'Allegation (reported)' && r.sources?.every(s => s.kind === 'primary')) warnings.push(`[${id}] allegation backed only by primary docs - check status`);
});

const byStatus = {};
records.forEach(r => byStatus[r.status] = (byStatus[r.status] || 0) + 1);
warnings.forEach(w => console.warn('WARN  ' + w));
if (errors.length) { errors.forEach(e => console.error('ERROR ' + e)); console.error(`\n${errors.length} error(s) in ${records.length} records`); process.exit(1); }
console.log(`OK: ${records.length} records valid, ${records.reduce((n, r) => n + r.sources.length, 0)} source links.`);
console.log('By status:', byStatus);
