import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'i-am-real-logic-tests-'));

try {
  const tscPath = path.resolve('node_modules/typescript/bin/tsc');
  execFileSync(
    process.execPath,
    [
      tscPath,
      '--outDir',
      outDir,
      '--module',
      'commonjs',
      '--moduleResolution',
      'node',
      '--target',
      'ES2022',
      '--esModuleInterop',
      '--resolveJsonModule',
      '--strict',
      '--skipLibCheck',
      '--noEmit',
      'false',
      'tests/logic/node-shims.d.ts',
      'tests/logic/foundations.test.ts',
      'tests/logic/inquiry.test.ts',
      'tests/logic/confrontation-verdict.test.ts',
      'tests/logic/catalogue-coverage.test.ts',
      'tests/logic/feedback.test.ts',
      'tests/logic/admin-analytics.test.ts',
    ],
    { stdio: 'inherit' },
  );

  const testFiles = [
    path.join(outDir, 'tests/logic/foundations.test.js'),
    path.join(outDir, 'tests/logic/inquiry.test.js'),
    path.join(outDir, 'tests/logic/confrontation-verdict.test.js'),
    path.join(outDir, 'tests/logic/catalogue-coverage.test.js'),
    path.join(outDir, 'tests/logic/feedback.test.js'),
    path.join(outDir, 'tests/logic/admin-analytics.test.js'),
  ];
  execFileSync(process.execPath, ['--test', ...testFiles], {
    stdio: 'inherit',
    env: { ...process.env, NODE_PATH: path.resolve('node_modules') },
  });
} finally {
  fs.rmSync(outDir, { recursive: true, force: true });
}
