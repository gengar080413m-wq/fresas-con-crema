// Convierte las fotos PNG de assets/img a WebP con el Chrome instalado
// (canvas.toBlob), sin añadir dependencias. Conserva tamaño y transparencia.
// Uso: node tools/to-webp.mjs [calidad 0-1]
import { chromium } from '@playwright/test';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = new URL('../assets/img/', import.meta.url);
const quality = Number(process.argv[2] || 0.86);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

for (const name of (await readdir(dir)).filter((f) => f.endsWith('.png'))) {
  const png = await readFile(new URL(name, dir));
  const b64 = await page.evaluate(async ({ data, q }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', q));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (const x of buf) s += String.fromCharCode(x);
    return btoa(s);
  }, { data: png.toString('base64'), q: quality });
  const out = Buffer.from(b64, 'base64');
  await writeFile(new URL(name.replace(/\.png$/, '.webp'), dir), out);
  console.log(`${name.padEnd(28)} ${(png.length / 1024).toFixed(0).padStart(5)} KB -> ${(out.length / 1024).toFixed(0).padStart(4)} KB`);
}
await browser.close();
