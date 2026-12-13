// Unit tests (npm test) run in Node, which has no localStorage: a plain in-memory one, emptied before each test,
// stands in for the browser's.
import { beforeEach } from 'vitest'

const store = new Map()
globalThis.localStorage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
    removeItem: k => { store.delete(k) },
    clear: () => store.clear(),
    key: i => [...store.keys()][i] ?? null,
    get length() { return store.size },
}
beforeEach(() => store.clear())
