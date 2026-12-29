// Sample a thumbnail to detect the site's striped placeholder, including different encodings.
(() => {
  // rgba: a picture's pixels, shrunk to about 48 x 72.
  function isStriped(rgba, width, height) {
    let colour = 0, across = 0, down = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      colour += Math.max(rgba[i], rgba[i + 1], rgba[i + 2]) - Math.min(rgba[i], rgba[i + 1], rgba[i + 2]);
      if (x) across += Math.abs(rgba[i] - rgba[i - 4]);
      if (y) down += Math.abs(rgba[i] - rgba[i - width * 4]);
    }
    const n = width * height;
    // No colour, almost flat from side to side, but changing sharply from row to row.
    return colour / n < 1 && across / n < 7 && down / n > 8 && down > across * 2;
  }

  const api = { isStriped };
  if (typeof module !== 'undefined') module.exports = api;
  else globalThis.Stripes = api;
})();
