// Browsers fail requests with ERR_INSUFFICIENT_RESOURCES when thousands are
// started at once, so chunk reads go through these helpers.

// Most chunk reads in flight at once, across every dataset on the page.
export const MAX_CONCURRENT_CHUNK_READS = 32;

// Returns a function that runs tasks with at most `limit` in flight; the rest
// wait in order.
export const createLimiter = (limit: number) => {
  if (!Number.isInteger(limit) || limit < 1) {
    throw Error(`Concurrency limit must be a positive integer: ${limit}`);
  }
  let active = 0;
  const waiting: (() => void)[] = [];
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active < limit) {
      active++;
    } else {
      // A finishing task hands its slot straight to us.
      await new Promise<void>((resolve) => waiting.push(resolve));
    }
    try {
      return await task();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else active--;
    }
  };
};

// Like Promise.all(items.map(fn)), but with at most `limit` calls in flight.
// Results keep the input order. After a failure no new calls start.
export const mapWithConcurrency = async <T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> => {
  if (!Number.isInteger(limit) || limit < 1) {
    throw Error(`Concurrency limit must be a positive integer: ${limit}`);
  }
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && nextIndex < items.length) {
      const i = nextIndex++;
      try {
        results[i] = await fn(items[i], i);
      } catch (e) {
        failed = true;
        throw e;
      }
    }
  };
  const numWorkers = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: numWorkers }, worker));
  return results;
};

// Shared by the LINDI and zarr clients so the cap holds page-wide.
export const limitChunkRead = createLimiter(MAX_CONCURRENT_CHUNK_READS);
