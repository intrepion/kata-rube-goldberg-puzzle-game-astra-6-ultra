import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const tool = path.dirname(fileURLToPath(import.meta.url));
const cwd = path.resolve(tool, '../..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'oddly-coverage-'));
const raw = path.join(temp,'raw');
fs.mkdirSync(raw);
const base = {...process.env, KATA_COVERAGE_CONFIG:path.join(tool, 'scope.private.json')};
delete base.KATA_COVERAGE_RUN;
function run(args, extra = {}) {
  const r = spawnSync(process.execPath, args, {cwd, env:{...base,...extra}, stdio:'inherit'});
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error('Coverage command failed: ' + (r.status ?? r.signal));
}
run(['--import', pathToFileURL(path.join(tool, 'css.private.mjs')).href, '--import', pathToFileURL(path.join(tool, 'loader.mjs')).href, '--test', 'tests/engine.test.ts', 'tools/coverage/entry.test.mjs', 'tools/coverage/art.test.mjs', 'tools/coverage/storage.test.mjs'], {KATA_COVERAGE_RUN:raw});
run([path.join(tool,'report.mjs'),raw,path.join(temp,'coverage.json')]);
console.log('Coverage data: ' + path.join(temp,'coverage.json'));
