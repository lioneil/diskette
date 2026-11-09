// Whether a value is an object literal, as opposed to an array, a function, a class instance or null.
const isPlainObject = (value) => {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

// Copies source onto target, key by key, merging the object literals the two hold under the same key.
const mergeInto = (target, source) => {
  for (const [key, value] of Object.entries(source)) {
    target[key] = isPlainObject(value) ? mergeInto(isPlainObject(target[key]) ? { ...target[key] } : {}, value) : value;
  }
  return target;
};

/**
 * The value `V` a merge writes under the key `K` of `A`: when `A` has an object there and `V` is an object, the keys of
 * `V` over that object, and otherwise `V`.
 *
 * @template A, K, V
 * @typedef {K extends keyof A ? (A[K] extends object ? (V extends object ? Omit<A[K], keyof V> & V : V) : V) : V} MergedValue
 */

/**
 * The type of `B` merged onto `A`, one level deep: a key in both whose values are objects takes the keys of `B`'s value
 * over `A`'s, and any other key takes `B`'s value when `B` has it.
 *
 * @template A, B
 * @typedef {Omit<A, keyof B> & { [K in keyof B]: MergedValue<A, K, B[K]> }} Merged
 */

/**
 * Provides the deep merge of object literals. A later object wins on each key it sets; two object literals under the
 * same key are merged in turn, and any other value, such as an array, a function or a constructor, replaces the one
 * before it. The objects passed in are left as they are.
 *
 * @returns {{ merge: <T extends object>(...objects: Partial<T>[]) => T }} The function that merges the objects into a
 *   new one, later objects winning.
 */
export const useMerge = () => {
  const merge = (...objects) => objects.reduce((merged, object) => mergeInto(merged, object ?? {}), {});
  return { merge };
};
