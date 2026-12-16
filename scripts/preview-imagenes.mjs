#!/usr/bin/env node
/**
 * Copia dentro de la vista previa las fotos que vienen de lapapa.com.ar.
 * El visor de artefactos de Claude no permite imágenes de otros sitios, así
 * que se descargan, se achican (máx. 1200 px, WebP) y se enlazan de forma relativa.
 *
 * Uso: node scripts/preview-imagenes.mjs <carpeta-de-la-vista-previa> <carpeta-cache>
 */
import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';

const [dir, cache] = process.argv.slice(2);
if (!dir || !cache) { console.error('Uso: preview-imagenes.mjs <carpeta> <cache>'); process.exit(1); }
await mkdir(path.join(dir, 'media'), { recursive: true });
await mkdir(cache, { recursive: true });

async function walk(d) {
  const out = [];
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const RE = /https:\/\/(?:www\.)?lapapa\.com\.ar\/[^"'\s)]+\.(?:jpe?g|png|webp|gif)/gi;
const files = await walk(dir);
const urls = new Set();
for (const f of files) for (const m of (await readFile(f, 'utf8')).matchAll(RE)) urls.add(m[0]);

const local = new Map();
let i = 0, fallas = 0;
for (const url of urls) {
  i++;
  const name = createHash('sha1').update(url).digest('hex').slice(0, 16) + '.webp';
  const cached = path.join(cache, name);
  try {
    if (!existsSync(cached)) {
      const res = await fetch(url, { headers: { 'User-Agent': 'LaPapa-VistaPrevia/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await sharp(buf).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 68 }).toFile(cached);
      await new Promise((r) => setTimeout(r, 300));
    }
    await copyFile(cached, path.join(dir, 'media', name));
    local.set(url, name);
  } catch (e) {
    fallas++;
    console.warn(`  no se pudo copiar ${url}: ${e.message}`);
  }
  if (i % 20 === 0) console.log(`  ${i}/${urls.size}`);
}

for (const f of files) {
  const depth = path.relative(dir, f).split(path.sep).length - 1;
  const prefix = depth ? '../'.repeat(depth) : './';
  let s = await readFile(f, 'utf8');
  s = s.replace(RE, (u) => (local.has(u) ? `${prefix}media/${local.get(u)}` : u));
  await writeFile(f, s);
}
console.log(`Imágenes: ${local.size} copiadas, ${fallas} con error.`);
