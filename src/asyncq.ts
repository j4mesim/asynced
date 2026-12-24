import { newPromisePair } from "./internal.js";
import { validish } from "./simple.js";

type Waiter<T> = {
  resolve: (value: T | Promise<T>) => void;
  reject: (reason?: unknown) => void;
};

type EnqueueWaiter<T> = {
  value: T | Promise<T>;
  resolve: () => void;
  reject: (reason?: unknown) => void;
};

/** Rejects a `dequeue()` that can never get an item, as the queue is closed. */
export class QueueClosedError extends Error {
  override name = "QueueClosedError";

  constructor() {
    super("The queue is closed.");
  }
}

export class AsyncQueue<T> {
  private promises: Promise<T>[];
  private waiters: Set<Waiter<T>>;
  private enqueuers: EnqueueWaiter<T>[];
  private _closed = false;
  private maxSize?: number;
  /** This queue's own, so that a loop can tell it from an item's error. */
  private closedError = new QueueClosedError();

  constructor(options?: { signal?: AbortSignal; maxSize?: number }) {
    this.waiters = new Set();
    this.promises = [];
    this.enqueuers = [];
    this._closed = false;
    this.maxSize = options?.maxSize;

    if (options?.signal) {
      if (options.signal.aborted) {
        this._closed = true;
      } else {
        options.signal.addEventListener(
          "abort",
          () => {
            this._closed = true;
            this.waiters.forEach((waiter) =>
              waiter.reject(options.signal?.reason),
            );
            this.waiters.clear();
            this.enqueuers.forEach((enqueuer) =>
              enqueuer.reject(options.signal?.reason),
            );
            this.enqueuers = [];
          },
          { once: true },
        );
      }
    }
  }

  get closed() {
    return this._closed;
  }

  close() {
    if (this._closed) throw new Error("Cannot close a queue more than once.");
    this._closed = true;
    // Consumers only wait when no items are left, so none will come.
    this.waiters.forEach((waiter) => waiter.reject(this.closedError));
    this.waiters.clear();
  }

  async enqueue(t: Promise<T> | T) {
    if (this._closed) throw new Error("Cannot add to closed queue.");

    if (validish(this.maxSize) && this.promises.length >= this.maxSize) {
      await new Promise<void>((resolve, reject) => {
        this.enqueuers.push({ value: t, resolve, reject });
      });
      return;
    }

    const waiter: Waiter<T> | undefined = this.waiters.values().next().value;
    if (waiter) {
      this.waiters.delete(waiter);
      waiter.resolve(t);
    } else {
      const pair = newPromisePair<T>();
      this.promises.push(pair.promise);
      pair.resolve(t);
    }
  }

  private _processNextEnqueuer() {
    const enqueuer = this.enqueuers.shift();
    if (!enqueuer) return;

    const pair = newPromisePair<T>();
    this.promises.push(pair.promise);
    pair.resolve(enqueuer.value);
    enqueuer.resolve();
  }

  async dequeue(options?: { signal?: AbortSignal }) {
    const signal = options?.signal;
    if (signal?.aborted) throw new Error(signal.reason);

    const promise = this.promises.shift();
    if (promise) {
      this._processNextEnqueuer();
      return promise;
    }
    if (this._closed) throw this.closedError;

    const { promise: pairPromise, ...waiter } = newPromisePair<T>();
    this.waiters.add(waiter);

    if (signal) {
      const onAbort = () => {
        if (this.waiters.delete(waiter)) {
          waiter.reject(signal.reason);
        }
      };
      signal.addEventListener("abort", onAbort, { once: true });
      // Not `finally`, which would reject too, with nobody to handle it.
      const cleanUp = () => signal.removeEventListener("abort", onAbort);
      pairPromise.then(cleanUp, cleanUp);
    }

    return pairPromise;
  }

  empty() {
    return !this.size;
  }

  blocked() {
    return !!this.waiters.size;
  }

  get size() {
    return this.promises.length - this.waiters.size;
  }

  [Symbol.asyncIterator](options?: {
    signal?: AbortSignal;
  }): AsyncIterableIterator<T> {
    return {
      next: async (): Promise<IteratorResult<T>> => {
        if (options?.signal?.aborted) {
          throw options.signal.reason;
        }

        if (this._closed && this.empty()) {
          return { done: true, value: undefined };
        }

        try {
          return { done: false, value: await this.dequeue(options) };
        } catch (error) {
          if (error !== this.closedError) throw error;
          return { done: true, value: undefined };
        }
      },
      [Symbol.asyncIterator]() {
        return this;
      },
    };
  }
}
