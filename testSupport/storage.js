export function memoryStorage(seed = {}) {
  const values = new Map(Object.entries(seed));
  return { get: async key => structuredClone(values.get(key)), set: async (key, value) => { values.set(key, structuredClone(value)); },
    delete: async key => { values.delete(key); }, keys: async () => [...values.keys()] };
}
