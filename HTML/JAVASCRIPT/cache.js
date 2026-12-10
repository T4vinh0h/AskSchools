(function () {
  const cache = new Map();
  const TTL_DEFAULT = 300000; // 5 minutos

  function get(key) {
    const item = cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiry) {
      cache.delete(key);
      return null;
    }

    return item.value;
  }

  function set(key, value, ttl = TTL_DEFAULT) {
    cache.set(key, {
      value,
      expiry: Date.now() + ttl
    });
  }

  function delete(key) {
    cache.delete(key);
  }

  function clear() {
    cache.clear();
  }

  function invalidate(prefix) {
    for (const key of cache.keys()) {
      if (key.startsWith(prefix)) {
        cache.delete(key);
      }
    }
  }

  async function getOrFetch(key, fetcher, ttl = TTL_DEFAULT) {
    const cached = get(key);
    if (cached !== null) {
      return cached;
    }

    const value = await fetcher();
    set(key, value, ttl);
    return value;
  }

  window.cache = {
    get,
    set,
    delete,
    clear,
    invalidate,
    getOrFetch
  };
})();
