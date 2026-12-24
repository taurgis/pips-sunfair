/** @file A queue that gives the cheapest first. Among equals the one that came first, so that the order is fixed. */
export function makeQueue() {
  const items = [];
  let made = 0;
  const before = (a, b) => a.key < b.key || (a.key === b.key && a.order < b.order);
  return {
    get size() {
      return items.length;
    },
    push(value, key) {
      const item = { value, key, order: made++ };
      let i = items.length;
      items.push(item);
      while (i > 0 && before(item, items[(i - 1) >> 1])) {
        items[i] = items[(i - 1) >> 1];
        i = (i - 1) >> 1;
      }
      items[i] = item;
    },
    pop() {
      const top = items[0];
      const last = items.pop();
      if (items.length) {
        let i = 0;
        for (;;) {
          let j = 2 * i + 1;
          if (j + 1 < items.length && before(items[j + 1], items[j])) j++;
          if (j >= items.length || !before(items[j], last)) break;
          items[i] = items[j];
          i = j;
        }
        items[i] = last;
      }
      return top.value;
    },
  };
}
