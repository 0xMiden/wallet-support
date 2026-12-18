import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { recordFileName, writeRecordFile } from './deploy-record.mjs';

const RECORDS = fileURLToPath(new URL('../../tasks/deployments/', import.meta.url));

const record = (deployedAt, branch, commit = '0d2755257206c74d084590a89e8ef3f3dea0a31e') => ({ deployedAt, branch, commit });

test('a record file is named by when it was deployed, then the preview branch and the short commit', () => {
  assert.equal(
    recordFileName(record('2026-12-11T07:36:42.577Z', 'deploy-records')),
    '2026-12-11T07-36-42-577Z-deploy-records-0d27552.json'
  );
});

test('sorted by name is sorted by time, whatever the branch is called', () => {
  const records = [
    record('2026-12-10T08:09:23.142Z', 'zeta'),
    record('2026-12-10T08:09:23.143Z', 'alpha'),
    record('2026-12-11T00:00:00.000Z', 'beta')
  ];
  const names = records.map(recordFileName);
  assert.deepEqual([...names].sort(), names);
});

test('a missing folder is made, and an existing record is never replaced', () => {
  const root = mkdtempSync(join(tmpdir(), 'deploy-record-'));
  try {
    const directory = join(root, 'tasks', 'deployments');
    const first = { ...record('2026-12-11T07:36:42.577Z', 'deploy-records'), deploymentId: 'first' };
    const file = writeRecordFile(directory, first);
    assert.ok(existsSync(file));
    assert.equal(readFileSync(file, 'utf8'), `${JSON.stringify(first)}\n`);
    assert.throws(() => writeRecordFile(directory, { ...first, deploymentId: 'second' }), /EEXIST/);
    assert.equal(readFileSync(file, 'utf8'), `${JSON.stringify(first)}\n`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('every committed record is one line of JSON, in the file its own contents name', () => {
  for (const name of readdirSync(RECORDS).filter(file => file.endsWith('.json'))) {
    const text = readFileSync(join(RECORDS, name), 'utf8');
    assert.equal(text.split('\n').filter(Boolean).length, 1, `${name} holds more than one line`);
    assert.equal(recordFileName(JSON.parse(text)), name, `${name} is not named from its own record`);
  }
});
