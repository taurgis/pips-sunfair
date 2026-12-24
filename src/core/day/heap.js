/**
 * @file What is to be decided, in order of time, then of kind, then of number, then of who asked first. The last
 * matters: without it, events for something that only comes later could turn two others round.
 */

const before = (a, b) => a.t - b.t || a.rank - b.rank || a.n - b.n || a.seq - b.seq;

export function createHeap() {
  const items = [];
  let seq = 0;
  return {
    get size() { return items.length; },
    push(item) {
      item.seq = seq++;
      let i = items.push(item) - 1;
      while (i) {
        const up = (i - 1) >> 1;
        if (before(items[i], items[up]) >= 0) break;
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
        if (next + 1 < items.length && before(items[next + 1], items[next]) < 0) next++;
        if (before(items[next], items[i]) >= 0) break;
        [items[i], items[next]] = [items[next], items[i]];
        i = next;
      }
      return top;
    },
  };
}
