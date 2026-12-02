import { requestResource, abortError } from './request.js';
import { safeUrl } from './extract.js';
import { portraitUrl } from './actressStore.js';

export async function cachePortrait(value, signal, { load = requestResource, encode = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  const cancel = () => reader.abort();
  const finish = (error, result) => { signal?.removeEventListener('abort', cancel); if (error) reject(error); else resolve(result); };
  reader.onload = () => finish(null, reader.result);
  reader.onerror = () => finish(new Error('Could not read portrait'));
  reader.onabort = () => finish(abortError());
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) { finish(abortError()); return; }
  reader.readAsDataURL(blob);
}) } = {}) {
  const url = safeUrl(value); if (!url) throw new Error('Enter a valid picture URL');
  if (signal?.aborted) throw abortError();
  const response = await load(url, { signal, responseType: 'blob' });
  if (signal?.aborted) throw abortError();
  const blob = response.data;
  if (!blob || !Number.isFinite(blob.size) || blob.size > 2 * 1024 * 1024) throw new Error('Portrait cache supports PNG, JPEG, GIF or WebP up to 2 MB');
  // Some managers/servers omit or mislabel Content-Type. Inspect the bytes so
  // a valid portrait is accepted, while a 200 HTML challenge is never cached.
  if (typeof blob.slice !== 'function') throw new Error('Portrait response was not an image');
  const bytes = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  if (signal?.aborted) throw abortError();
  const starts = values => values.every((value, index) => bytes[index] === value);
  let type = null;
  if (starts([0xff, 0xd8, 0xff])) type = 'image/jpeg';
  else if (starts([137, 80, 78, 71, 13, 10, 26, 10])) type = 'image/png';
  else if (starts([71, 73, 70, 56]) && [55, 57].includes(bytes[4]) && bytes[5] === 97) type = 'image/gif';
  else if (starts([82, 73, 70, 70]) && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80) type = 'image/webp';
  if (!type) throw new Error('Portrait response was not a PNG, JPEG, GIF or WebP image (the host may have returned a block page)');
  const data = await encode(blob.type === type ? blob : blob.slice(0, blob.size, type));
  if (signal?.aborted) throw abortError();
  const safe = portraitUrl(data);
  if (!safe || !safe.startsWith('data:')) throw new Error('Invalid cached portrait');
  return safe;
}
