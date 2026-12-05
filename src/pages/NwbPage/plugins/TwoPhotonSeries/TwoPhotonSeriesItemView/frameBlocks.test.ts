import { describe, expect, it } from "vitest";
import { FrameBlocks } from "./frameBlocks";

// Ten frames of two values each; frame i holds [i, i].
const setup = () => {
  const reads: [number, number][] = [];
  const blocks = new FrameBlocks(
    async (start, end) => {
      reads.push([start, end]);
      const out = new Uint16Array((end - start) * 2);
      for (let i = start; i < end; i++)
        out.fill(i, (i - start) * 2, (i - start + 1) * 2);
      return out;
    },
    2,
    10,
  );
  return { reads, blocks };
};

describe("FrameBlocks", () => {
  it("reads one frame at a time when stepping", async () => {
    const { reads, blocks } = setup();
    expect([...(await blocks.get(3, 1))]).toEqual([3, 3]);
    expect(reads).toEqual([[3, 4]]);
  });

  it("reads a block while playing and the next ones behind it", async () => {
    const { reads, blocks } = setup();
    expect([...(await blocks.get(0, 3, 2))]).toEqual([0, 0]);
    expect(reads).toEqual([
      [0, 3],
      [3, 6],
      [6, 9],
    ]);
    expect([...(await blocks.get(2, 3, 2))]).toEqual([2, 2]);
    expect([...(await blocks.get(4, 3, 2))]).toEqual([4, 4]);
    expect(reads).toEqual([
      [0, 3],
      [3, 6],
      [6, 9],
      [9, 10],
    ]);
  });

  it("cancels the reads queued past a frame and keeps the one shown", async () => {
    const canceled: number[] = [];
    const blocks = new FrameBlocks(
      (start, _end, canceler) => {
        canceler.onCancel.push(() => canceled.push(start));
        return new Promise<Uint16Array>(() => {});
      },
      2,
      10,
    );
    void blocks.get(0, 4, 2);
    blocks.clear(0);
    expect(canceled).toEqual([4, 8]);
  });

  it("starts over after a jump", async () => {
    const { reads, blocks } = setup();
    await blocks.get(0, 4);
    await blocks.get(9, 1);
    expect(reads[reads.length - 1]).toEqual([9, 10]);
  });
});
