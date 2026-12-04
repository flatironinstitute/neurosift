import type { Canceler } from "@remote-h5-file";
import { splitFrames } from "./frameStepping";

type Frames<T> = { subarray(a: number, b: number): T; length: number };
type Block<T> = {
  start: number;
  end: number;
  frames: Promise<Map<number, T>>;
  canceler: Canceler;
};

/** Reads frames in blocks while playing, with `ahead` more blocks loading behind the one shown. */
export class FrameBlocks<T extends Frames<T>> {
  private blocks: Block<T>[] = [];

  constructor(
    private read: (
      start: number,
      end: number,
      canceler: Canceler,
    ) => Promise<T>,
    private frameSize: number,
    private numFrames: number,
  ) {}

  async get(index: number, count: number, ahead = 1): Promise<T> {
    let block = this.blocks.find((b) => b.start <= index && index < b.end);
    if (!block) {
      this.clear();
      block = this.load(index, count);
      this.blocks = [block];
    }
    this.blocks = this.blocks.filter((b) => b.end > index);
    for (let last = block, k = 0; count > 1 && k < ahead; k++) {
      if (last.end >= this.numFrames) break;
      const end = last.end;
      last =
        this.blocks.find((b) => b.start === end) ??
        this.push(this.load(end, count));
    }
    return (await block.frames).get(index)!;
  }

  private push(block: Block<T>) {
    this.blocks.push(block);
    return block;
  }

  /** Drops the blocks past frame `after`, so waiting reads don't hold up others. */
  clear(after = -1) {
    const [keep, drop] = [
      this.blocks.filter((b) => b.start <= after),
      this.blocks.filter((b) => b.start > after),
    ];
    drop.forEach((b) => b.canceler.onCancel.forEach((f) => f()));
    this.blocks = keep;
  }

  private load(start: number, count: number): Block<T> {
    const end = Math.min(start + count, this.numFrames);
    const canceler: Canceler = { onCancel: [] };
    const block: Block<T> = {
      start,
      end,
      canceler,
      frames: this.read(start, end, canceler).then((data) =>
        splitFrames(data, start, this.frameSize),
      ),
    };
    block.frames.catch(() => {
      this.blocks = this.blocks.filter((b) => b !== block);
    });
    return block;
  }
}
