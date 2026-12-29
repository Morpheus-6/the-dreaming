const test = require('node:test');
const assert = require('node:assert/strict');
const { isStriped } = require('../stripes.js');

const W = 48, H = 72;
const picture = colour => { const p = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.set([...colour(x, y), 255], (y * W + x) * 4); return p; };
const grey = v => [v, v, v];

test('recognises the site\'s grey stripes', () => {
  assert.equal(isStriped(picture((x, y) => grey((y % 4 < 2 ? 150 : 185) + (x > 14 && x < 19 && y % 8 < 3 ? 25 : 0) + (x * 7 + y) % 5)), W, H), true);
});
test('accepts a colour page, even one with horizontal bands', () => {
  assert.equal(isStriped(picture((x, y) => (y % 4 < 2 ? [200, 120, 60] : [60, 90, 160])), W, H), false);
});
test('accepts a black and white drawing', () => {
  assert.equal(isStriped(picture((x, y) => grey((Math.floor(x / 5) + Math.floor(y / 6)) % 2 ? 235 : 25)), W, H), false);
});
test('accepts a black and white page of text', () => {
  assert.equal(isStriped(picture((x, y) => grey(y % 4 < 2 && x > 5 && x < 43 && (x * 13 + y * 5) % 7 > 1 ? 60 : 250)), W, H), false);
});
test('accepts blank and softly shaded pages', () => {
  assert.equal(isStriped(picture(() => grey(255)), W, H), false);
  assert.equal(isStriped(picture((x, y) => grey(y * 3)), W, H), false);
});
