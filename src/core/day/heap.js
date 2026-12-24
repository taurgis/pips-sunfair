/** @file What is to be decided, in order of time, then of kind, then of number. */

const before = (a, b) => a.t < b.t || (a.t === b.t && (a.rank < b.rank || (a.rank === b.rank && a.n < b.n)));

export function createHeap() {
  const items = [];
  return {
    get size() { return items.length; },
    push(item) {
      let i = items.push(item) - 1;
      while (i) {
        const up = (i - 1) >> 1;
        if (!before(items[i], items[up])) break;
        [items[i], items[up]] = [items[up], items[i]];
        i = up;
      }
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (!items.length) return top;
      items[0] = last;
      for (let i = 0; ;) {
        let next = 2 * i + 1;
        if (next >= items.length) break;
        if (next + 1 < items.length && before(items[next + 1], items[next])) next++;
        if (!before(items[next], items[i])) break;
        [items[i], items[next]] = [items[next], items[i]];
        i = next;
      }
      return top;
    },
  };
}
