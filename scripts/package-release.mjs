// Packs dist/ and dist-server/ into one archive for candeliber-deploy. Run it with
// `npm run release`, which tests and builds first, so both folders are from one build.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const run = (command, args, options = {}) => execFileSync(command, args, { cwd: root, encoding: 'utf8', ...options });

const commit = run('git', ['rev-parse', '--short', 'HEAD']).trim();
const hasChanges = run('git', ['status', '--porcelain']).trim() !== '';
const date = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
const file = `release/candeliber-${date}-${commit}${hasChanges ? '-modified' : ''}.tar.gz`;

mkdirSync(`${root}release`, { recursive: true });
// Leaves out macOS metadata, which would add extra "._" files on the server.
run('tar', ['--format', 'ustar', '--no-xattrs', '--exclude', '.DS_Store', '-czf', file, 'dist', 'dist-server'], {
    env: { ...process.env, COPYFILE_DISABLE: '1' }
});

console.log(`\n${file}`);
console.log(`SHA-256: ${createHash('sha256').update(readFileSync(root + file)).digest('hex')}`);
if (hasChanges) {
    console.warn('Warning: this includes changes that are not committed.');
}
