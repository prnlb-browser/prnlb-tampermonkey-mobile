import { abortError } from './request.js';

/** Two workers, in-flight deduplication, and a bounded in-memory LRU cache. */
export function createTopicQueue(worker, { concurrency = 2, cacheLimit = 40, onState = () => {} } = {}) {
  const cache = new Map();
  const jobs = new Map();
  let waiting = [];
  let active = 0;
  function pump() {
    while (active < concurrency && waiting.length) {
      const job = waiting.shift();
      if (job.controller.signal.aborted) continue;
      active++;
      onState(job.url, 'loading');
      Promise.resolve().then(() => {
        if (job.controller.signal.aborted) throw abortError();
        return worker(job.url, job.controller.signal);
      }).then(result => {
        if (job.controller.signal.aborted) return;
        cache.delete(job.url);
        cache.set(job.url, result);
        while (cache.size > cacheLimit) cache.delete(cache.keys().next().value);
        onState(job.url, 'ready', result);
        job.resolve(result);
      }, error => {
        if (job.controller.signal.aborted) return;
        onState(job.url, 'error');
        job.reject(error);
      }).finally(() => {
        active--;
        if (jobs.get(job.url) === job) jobs.delete(job.url);
        pump();
      });
    }
  }
  function cancel(url) {
    const job = jobs.get(url);
    if (!job) return;
    waiting = waiting.filter(item => item !== job);
    jobs.delete(url); job.controller.abort(); job.reject(abortError());
    onState(url, 'idle');
  }
  return {
    cancel,
    load(url, { priority = false } = {}) {
      if (cache.has(url)) {
        const result = cache.get(url); cache.delete(url); cache.set(url, result);
        onState(url, 'ready', result);
        return Promise.resolve(result);
      }
      if (jobs.has(url)) {
        const job = jobs.get(url);
        if (priority && waiting.includes(job)) { waiting = waiting.filter(item => item !== job); waiting.unshift(job); }
        return job.promise;
      }
      const job = { url, controller: new AbortController() };
      job.promise = new Promise((resolve, reject) => { job.resolve = resolve; job.reject = reject; });
      jobs.set(url, job);
      if (priority) waiting.unshift(job); else waiting.push(job);
      onState(url, 'queued'); pump();
      return job.promise;
    },
    cancelAll() {
      for (const url of [...jobs.keys()]) cancel(url);
    },
    clearCache() { cache.clear(); },
  };
}
