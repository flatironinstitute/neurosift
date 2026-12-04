import { describe, expect, it } from "vitest";
import { createLimiter, mapWithConcurrency } from "./concurrency";

// A task that resolves after a short, item-dependent delay and records how
// many tasks were running at once.
const makeTracker = () => {
  let active = 0;
  let peak = 0;
  const run = async <T>(value: T, delayMs: number): Promise<T> => {
    active++;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    active--;
    return value;
  };
  return { run, peak: () => peak, active: () => active };
};

describe("mapWithConcurrency", () => {
  it("returns results in input order", async () => {
    const items = Array.from({ length: 50 }, (_, i) => i);
    const t = makeTracker();
    const out = await mapWithConcurrency(items, 4, (x) =>
      t.run(x * 2, (x * 7) % 5),
    );
    expect(out).toEqual(items.map((x) => x * 2));
  });

  it("never runs more than the limit at once", async () => {
    const items = Array.from({ length: 100 }, (_, i) => i);
    const t = makeTracker();
    await mapWithConcurrency(items, 8, (x) => t.run(x, x % 3));
    expect(t.peak()).toBe(8);
  });

  it("passes the index and handles fewer items than the limit", async () => {
    const out = await mapWithConcurrency(["a", "b"], 32, async (x, i) => x + i);
    expect(out).toEqual(["a0", "b1"]);
  });

  it("returns an empty array for no items", async () => {
    expect(await mapWithConcurrency([], 4, async () => 1)).toEqual([]);
  });

  it("rejects on failure and starts no new calls", async () => {
    const started: number[] = [];
    const items = Array.from({ length: 20 }, (_, i) => i);
    await expect(
      mapWithConcurrency(items, 2, async (x) => {
        started.push(x);
        await new Promise((resolve) => setTimeout(resolve, 1));
        if (x === 3) throw Error("boom");
        return x;
      }),
    ).rejects.toThrow("boom");
    // Wait for any worker still mid-call to settle.
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(started.length).toBeLessThan(items.length);
  });

  it("rejects a limit below one", async () => {
    await expect(mapWithConcurrency([1], 0, async (x) => x)).rejects.toThrow();
  });
});

describe("createLimiter", () => {
  it("caps tasks in flight across callers and runs them all", async () => {
    const limit = createLimiter(3);
    const t = makeTracker();
    const out = await Promise.all(
      Array.from({ length: 30 }, (_, i) => limit(() => t.run(i, i % 4))),
    );
    expect(out).toEqual(Array.from({ length: 30 }, (_, i) => i));
    expect(t.peak()).toBe(3);
    expect(t.active()).toBe(0);
  });

  it("frees the slot when a task fails", async () => {
    const limit = createLimiter(1);
    await expect(
      limit(async () => {
        throw Error("fail");
      }),
    ).rejects.toThrow("fail");
    expect(await limit(async () => "next")).toBe("next");
  });

  it("starts waiting tasks in the order they arrived", async () => {
    const limit = createLimiter(1);
    const order: number[] = [];
    await Promise.all(
      [0, 1, 2, 3].map((i) =>
        limit(async () => {
          order.push(i);
          await new Promise((resolve) => setTimeout(resolve, 1));
        }),
      ),
    );
    expect(order).toEqual([0, 1, 2, 3]);
  });

  it("rejects a limit below one", () => {
    expect(() => createLimiter(0)).toThrow();
  });
});
