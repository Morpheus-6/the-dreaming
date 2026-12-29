// Let the site's normal reader prepare the image list. Its initial HTML contains placeholders.
// This view has no preload, Node access, or access to the app's download commands.
const { BrowserWindow } = require('electron');
const { setTimeout: delay } = require('node:timers/promises');
const { SITE, HOST } = require('./site.js');

function imageAddress(value) {
  const u = new URL(value, SITE);
  if (u.protocol !== 'https:' || u.port || u.username || u.password ||
      !(u.hostname === HOST || u.hostname.endsWith('.' + HOST))) throw Error('Unexpected page address');
  return u.href;
}

function readChapter() {
  const d = window.__DATA__;
  if (!d?.images?.length) return null;
  // The cover can finish before the reader has prepared the other pages.
  const ready = Array.from(document.querySelectorAll('.reader__item-wrap[data-page] img[src]')).find(img => {
    const i = +img.closest('[data-page]').dataset.page - 1;
    return (i > 0 || (+d.pages || d.images.length) === 1) && img.complete && img.naturalWidth > 0 &&
      d.images[i] && img.currentSrc === new URL(d.images[i], location.href).href;
  });
  if (!ready) return null;
  const { news_id, chapter_id, chapters, pages, post_link, post_title, post_poster, prev, next } = d;
  const sample = ready.naturalWidth === 1000 && ready.naturalHeight === 1500 ? ready.currentSrc : null;
  return { news_id, chapter_id, sample, chapters: chapters.map(({ id, title }) => ({ id, title })),
    images: d.images.slice(0, +pages || d.images.length), pages, post_link, post_title, post_poster, prev, next };
}

async function loadChapter(news, chapter) {
  if (![news, chapter].every(v => Number.isSafeInteger(v) && v > 0)) throw Error('Invalid issue');
  const target = SITE + '/reader/' + news + '/' + chapter;
  const view = new BrowserWindow({ show: false, width: 1200, height: 920, webPreferences: { sandbox: true, contextIsolation: true,
    nodeIntegration: false, backgroundThrottling: false } });
  const page = view.webContents;
  page.setAudioMuted(true);
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  const stay = event => { if (new URL(event.url).origin !== SITE) event.preventDefault(); };
  page.on('will-navigate', stay);
  page.on('will-redirect', stay);
  let timer;
  const open = async () => {
    let failed;
    page.loadURL(target).catch(e => { if (e.code !== 'ERR_ABORTED') failed = e; });
    for (;;) {
      await delay(120);
      if (failed || page.isDestroyed()) throw Error('Could not open the issue');
      if (page.getURL().split(/[?#]/)[0] !== target || page.isLoadingMainFrame()) continue;
      const data = await page.executeJavaScript('(' + readChapter.toString() + ')()');
      if (!data) continue;
      if (+data.news_id !== news || +data.chapter_id !== chapter ||
          !data.images.length || (+data.pages && data.images.length !== +data.pages)) throw Error('Incomplete issue');
      data.images = data.images.map(imageAddress);
      if (data.post_poster) data.post_poster = imageAddress(data.post_poster);
      return data;
    }
  };
  try {
    return await Promise.race([open(), new Promise((_, reject) => {
      timer = setTimeout(() => {
        const check = !page.isDestroyed() && (page.getURL().startsWith(SITE + '/_c') ||
          page.getURL().startsWith(SITE + '/cdn-cgi') || /just a moment|security check/i.test(page.getTitle()));
        reject(Error(check ? 'Security check' : 'The site did not finish loading this issue. Try again.'));
      }, 25000);
    })]);
  } finally {
    clearTimeout(timer);
    if (!view.isDestroyed()) view.destroy();
  }
}

module.exports = { loadChapter, imageAddress };
