/* Pictures for posts. Each is resized in the browser before it is kept: 1600px wide at most,
   WebP where the browser can write it, JPEG otherwise. Until the post is published, pictures
   wait in this browser's storage, keyed by an id that the post's text refers to as local:<id>. */
import { store } from './util';

const KEY = 'pf-images';
const MAX_W = 1600;

export const draftImages = () => { const m = store.get(KEY); return m && typeof m === 'object' ? m : {}; };

export function prepImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) return reject(new Error('Choose a PNG, JPEG or WebP picture.'));
    if (file.size > 15 * 1024 * 1024) return reject(new Error('That picture is over 15 MB. Choose a smaller one.'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, MAX_W / img.naturalWidth), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      let src = c.toDataURL('image/webp', 0.82);
      if (src.indexOf('data:image/webp') !== 0) src = c.toDataURL('image/jpeg', 0.85);
      resolve({ src, w, h });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This browser could not open that picture. Try another file.')); };
    img.src = url;
  });
}

/* Returns the new id, or '' when storage is full. */
export function saveImage(pic) {
  const all = draftImages(), id = 'img-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  all[id] = pic;
  return store.set(KEY, all) ? id : '';
}

/* Forgets pictures the draft no longer mentions, or all of them once the post is published. */
export function pruneImages(body) {
  const all = draftImages(), text = String(body || '');
  Object.keys(all).forEach((id) => { if (text.indexOf('local:' + id) < 0) delete all[id]; });
  store.set(KEY, all);
}
