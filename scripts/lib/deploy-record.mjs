/**
 * A manual preview deploy's record: one file each in tasks/deployments/, so two
 * pull requests that both deploy a preview never change the same file.
 *
 * The name is when Cloudflare deployed it, then the preview branch and the
 * short commit, so sorted by name is sorted by time:
 *
 *   2026-12-10T08-09-23-142Z-contact-csp-fb9e9ef.json
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function recordFileName({ deployedAt, branch, commit }) {
  return `${deployedAt.replace(/[:.]/g, '-')}-${branch}-${commit.slice(0, 7)}.json`;
}

/**
 * Write the record as one line of JSON in its own file under directory and
 * return the file's path. By now the deploy is live, so a missing folder is
 * made rather than losing the record; 'wx' refuses to replace a file, so no
 * deploy can overwrite another's record.
 */
export function writeRecordFile(directory, record) {
  mkdirSync(directory, { recursive: true });
  const file = join(directory, recordFileName(record));
  writeFileSync(file, `${JSON.stringify(record)}\n`, { flag: 'wx' });
  return file;
}
