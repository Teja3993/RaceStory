export class ConcurrencyRateLimiter {
  constructor({ maxConcurrent = 2, minIntervalMs = 350 } = {}) {
    this.maxConcurrent = maxConcurrent;
    this.minIntervalMs = minIntervalMs;
    this.activeCount = 0;
    this.lastStartTime = 0;
    this.queue = [];
  }

  schedule(task) {
    return new Promise((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.#drain();
    });
  }

  #drain() {
    if (this.activeCount >= this.maxConcurrent || this.queue.length === 0) {
      return;
    }

    const now = Date.now();
    const waitMs = Math.max(0, this.lastStartTime + this.minIntervalMs - now);

    if (waitMs > 0) {
      setTimeout(() => this.#drain(), waitMs);
      return;
    }

    const { task, resolve, reject } = this.queue.shift();
    this.activeCount += 1;
    this.lastStartTime = Date.now();

    Promise.resolve()
      .then(task)
      .then(resolve, reject)
      .finally(() => {
        this.activeCount -= 1;
        this.#drain();
      });
  }
}
