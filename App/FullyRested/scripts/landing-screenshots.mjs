// Retakes the landing-page screenshots of the app: a fictional "Demo API" collection is written to a temp folder,
// a local server answers its requests on localhost, and the real Electron app is driven through help-screenshots.mjs
// (1440x900 at 2x), then each PNG is shrunk. Needs ../core/dist and dist/fullyrested built (npm run build).
// Usage: npm run landing:screenshots [-- <shot-name> ...]
// Env: SHOTS_OUT  output folder (default: website/img/fullyrested in the sibling Home repo when this repo is the
//                 FullyRested submodule, else docs/landing-images)
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDemoServer, writeDemoCollection } from './landing-demo.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..', '..');
const homeWebsite = path.resolve(repoRoot, '..', 'website');
const out = path.resolve(process.env.SHOTS_OUT ||
    (existsSync(homeWebsite) ? path.join(homeWebsite, 'img', 'fullyrested') : path.join(repoRoot, 'docs', 'landing-images')));
const MAX_BYTES = 300 * 1024;

const dir = mkdtempSync(path.join(tmpdir(), 'fr-landing-'));
const server = await startDemoServer();
let code = 1;
try {
    const collection = writeDemoCollection(dir);
    mkdirSync(out, { recursive: true });
    code = await new Promise((resolve) => {
        const child = spawn(process.execPath, [path.join(here, 'help-screenshots.mjs'), ...process.argv.slice(2)], {
            stdio: 'inherit',
            env: {
                ...process.env, SHOTS_MODULE: path.join(here, 'landing-shots.mjs'), SHOTS_COLLECTION: collection,
                SHOTS_OUT: out, SHOTS_WIDTH: '1440', SHOTS_HEIGHT: '900', SHOTS_SCALE: '2'
            }
        });
        child.on('exit', (c) => resolve(c ?? 1));
    });
    if (code === 0) await optimise(out);
} finally {
    server.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
process.exit(code);

// Palette-quantises each PNG with sharp when it is installed (an optional dev tool, not a dependency);
// otherwise leaves the files alone and says so. Warns about any file still over 300 KB.
async function optimise(folder) {
    let sharp;
    try { sharp = (await import('sharp')).default; } catch { console.warn('sharp not installed: PNGs left unoptimised (npm i --no-save sharp)'); }
    for (const f of readdirSync(folder).filter((n) => n.endsWith('.png'))) {
        const file = path.join(folder, f);
        if (sharp) {
            const buf = await sharp(readFileSync(file)).png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 }).toBuffer();
            if (buf.length < statSync(file).size) writeFileSync(file, buf);
        }
        const size = statSync(file).size;
        console.log(`${f}: ${(size / 1024).toFixed(0)} KB${size > MAX_BYTES ? '  (over 300 KB)' : ''}`);
    }
}
