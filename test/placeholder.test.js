const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {createDownloads} = require('../downloads');
test('rejects a valid-looking placeholder and rechecks partial files on retry', async t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'dreaming-pages-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const page = Buffer.from('RIFF....WEBPpage');
  const bad = Buffer.from('RIFF....WEBPstripes');
  const job = { news_id: 5, chapter_id: 7, title: 'Example', chapter: 'One', images: ['https://example.org/a','https://example.org/b'] };
  const options = { retryDelay: 1, isPlaceholder: async b => b.equals(bad) };
  const first = createDownloads(folder, async u => u.endsWith('/a') ? page : bad, options);
  await assert.rejects(first.save(job), /grey stripes/);
  assert.deepEqual(await first.list(), []);
  const file = path.join(folder, '5', '7', '002.webp');
  fs.writeFileSync(file, bad);
  const retry = createDownloads(folder, async url => {
    assert.equal(url, job.images[1]);
    return page;
  }, options);
  await retry.save(job);
  assert.deepEqual(fs.readFileSync(file), page);
  assert.equal((await retry.list())[0].chapters[0].files.length, 2);
});
