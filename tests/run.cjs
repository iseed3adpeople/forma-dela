// Run from the project root with Node.js, Playwright and Chromium available.
const {spawnSync} = require('node:child_process');
const path = require('node:path');
for (const suite of ['qa', 'new', 'flow', 'extra', 'brief', 'demos']) {
  const result = spawnSync(process.execPath, [path.join(__dirname, suite + '.cjs')], {stdio:'inherit'});
  if (result.status !== 0) process.exit(result.status ?? 1);
}
