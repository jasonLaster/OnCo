/**
 * Iterative deep freeze for shared read-only corpus structures in non-isolated Vitest workers.
 * Throws immediately (in strict mode) if any test accidentally mutates shared entities,
 * paper results, argument data, or decision models.
 */
export function deepFreeze<T>(root: T): T {
  if (!root || typeof root !== "object") return root;
  const seen = new WeakSet<object>();
  const stack: object[] = [root as object];
  while (stack.length > 0) {
    const obj = stack.pop()!;
    if (seen.has(obj)) continue;
    seen.add(obj);
    if (obj instanceof Map || obj instanceof Set || obj instanceof Date || obj instanceof RegExp || ArrayBuffer.isView(obj)) {
      continue;
    }
    if (!Object.isFrozen(obj)) Object.freeze(obj);
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        const v = obj[i];
        if (v && typeof v === "object") stack.push(v as object);
      }
    } else {
      const vals = Object.values(obj as Record<string, unknown>);
      for (let i = 0; i < vals.length; i++) {
        const v = vals[i];
        if (v && typeof v === "object") stack.push(v as object);
      }
    }
  }
  return root;
}

export function shouldFreezeSharedCorpus(): boolean {
  return Boolean(process.env.VITEST && process.env.ONCO_VITEST_FREEZE === "1");
}
