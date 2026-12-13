// Builds fonts/noto-sans-sc-display.woff2 from the Chinese page's own text:
// pyftsubset keeps exactly the glyphs zh/index.html uses, so the display
// weight of Noto Sans SC costs a few dozen kilobytes. Body text uses the
// system CJK fonts and needs no download. Run again whenever the Chinese
// copy changes.
//
// Usage: node subset-zh.mjs <path to NotoSansSC[wght].ttf>
// The font lives at https://github.com/google/fonts/tree/main/ofl/notosanssc
// (keep its OFL.txt next to it: the script copies it into fonts/ as well).
import { copyFile, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SITE = fileURLToPath(new URL('..', import.meta.url));
const source = process.argv[2];
if (!source) {
  console.error('Usage: node subset-zh.mjs <path to NotoSansSC[wght].ttf>');
  process.exit(1);
}

const html = await readFile(join(SITE, 'zh/index.html'), 'utf8');
// Every Han character and CJK punctuation mark the Chinese page uses,
// deduplicated. Latin text stays in Archivo and JetBrains Mono.
const text = [...new Set(html.match(/[\p{Script=Han}，。、：；！？·—（）「」]/gu))].sort().join('');
console.log(`Subsetting ${text.length} distinct characters`);

const dir = await mkdtemp(join(tmpdir(), 'oc-subset-'));
const textFile = join(dir, 'text.txt');
await writeFile(textFile, text, 'utf8');

const result = spawnSync(
  'uvx',
  [
    '--from', 'fonttools[woff]', 'pyftsubset', source,
    `--text-file=${textFile}`,
    `--output-file=${join(SITE, 'fonts/noto-sans-sc-display.woff2')}`,
    '--flavor=woff2',
    '--layout-features=*',
    '--name-IDs=0,1,2,3,4,5,6,13,14',
  ],
  { stdio: 'inherit' },
);
if (result.status !== 0) process.exit(result.status ?? 1);

await copyFile(join(dirname(source), 'OFL.txt'), join(SITE, 'fonts/OFL-NotoSansSC.txt'));
console.log('Wrote fonts/noto-sans-sc-display.woff2 and fonts/OFL-NotoSansSC.txt');
