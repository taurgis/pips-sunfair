/**
 * A canvas, a page and a clock that are not there, to lay fingers on. `finger(id)` gives one finger that can be
 * put down, moved and lifted; time passes only through `wait`.
 */
export function fakeGlass({ width = 375, height = 667 } = {}) {
  const listeners = new Map();
  const attributes = new Map([['aria-hidden', 'true']]);
  const add = (map) => (type, listener) => map.set(type, [...(map.get(type) ?? []), listener]);
  const drop = (map) => (type, listener) => map.set(type, (map.get(type) ?? []).filter((other) => other !== listener));
  const send = (map, type, detail) => {
    let stopped = false;
    const event = { button: 0, isPrimary: true, pointerType: 'touch', buttons: 1, preventDefault: () => { stopped = true; }, ...detail };
    for (const listener of [...(map.get(type) ?? [])]) listener(event);
    return stopped;
  };

  const canvas = {
    addEventListener: add(listeners),
    removeEventListener: drop(listeners),
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: (name) => attributes.delete(name),
    getAttribute: (name) => attributes.get(name) ?? null,
    setPointerCapture() {},
    focus() {},
  };
  const windowListeners = new Map();
  const page = { innerWidth: width, innerHeight: height, addEventListener: add(windowListeners), removeEventListener: drop(windowListeners) };

  let now = 0;
  let ids = 0;
  const timers = new Map();
  const frames = new Map();
  const clock = {
    now: () => now,
    later(run, ms) {
      const id = ++ids;
      timers.set(id, { at: now + ms, run });
      return () => timers.delete(id);
    },
    frame(run) {
      const id = ++ids;
      frames.set(id, run);
      return () => frames.delete(id);
    },
  };

  /** Time passes without the page getting to its timers, as when it is busy. */
  function busy(ms) {
    now += ms;
  }

  /** Time passes and the timers run, but no frame comes. */
  function ring(ms) {
    busy(ms);
    for (const [id, timer] of [...timers]) if (timer.at <= now && timers.delete(id)) timer.run();
  }

  function wait(ms) {
    ring(ms);
    const due = [...frames.values()];
    frames.clear();
    for (const run of due) run();
  }

  /** The fingers on the glass: the first that lands on an empty glass is the primary one. */
  const down = new Set();
  function finger(id, pointerType = 'touch') {
    let at = [0, 0];
    const event = (x, y, more = {}) => ({
      pointerId: id, pointerType, clientX: x, clientY: y, timeStamp: now, isPrimary: down.values().next().value === id, ...more,
    });
    const api = {
      down(x, y) {
        down.add(id);
        at = [x, y];
        send(listeners, 'pointerdown', event(x, y));
        return api;
      },
      move(x, y, ms = 16) {
        wait(ms);
        at = [x, y];
        send(listeners, 'pointermove', event(x, y));
        return api;
      },
      up(x = at[0], y = at[1], ms = 16) {
        wait(ms);
        send(listeners, 'pointerup', event(x, y));
        down.delete(id);
        return api;
      },
      cancel() {
        send(listeners, 'pointercancel', event(...at));
        down.delete(id);
        return api;
      },
    };
    return api;
  }

  return {
    canvas,
    page,
    clock,
    wait,
    busy,
    ring,
    finger,
    /** An event of the canvas. */
    send: (type, detail) => send(listeners, type, detail),
    /** A key on the page. @returns {boolean} whether it was stopped */
    key: (key, detail = {}) => send(windowListeners, 'keydown', { key, target: canvas, ...detail }),
    /** The window took another size, as when the device is turned. */
    resize(to, high) {
      Object.assign(page, { innerWidth: to, innerHeight: high });
      send(windowListeners, 'resize', {});
    },
    /** The page loses the fingers, as when another app comes to the front. */
    blur: () => send(windowListeners, 'blur', {}),
  };
}
