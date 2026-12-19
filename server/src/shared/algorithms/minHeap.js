export class MinHeap {
  constructor(compareFn) {
    this.compareFn = compareFn;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  peek() {
    return this.items[0] ?? null;
  }

  push(value) {
    this.items.push(value);
    this.#siftUp(this.items.length - 1);
  }

  pop() {
    if (this.items.length === 0) return null;
    if (this.items.length === 1) return this.items.pop();

    const root = this.items[0];
    this.items[0] = this.items.pop();
    this.#siftDown(0);
    return root;
  }

  #siftUp(index) {
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compareFn(this.items[i], this.items[parent]) >= 0) break;
      [this.items[i], this.items[parent]] = [this.items[parent], this.items[i]];
      i = parent;
    }
  }

  #siftDown(index) {
    let i = index;
    const n = this.items.length;

    while (true) {
      const left = (i << 1) + 1;
      const right = left + 1;
      let smallest = i;

      if (left < n && this.compareFn(this.items[left], this.items[smallest]) < 0) {
        smallest = left;
      }
      if (right < n && this.compareFn(this.items[right], this.items[smallest]) < 0) {
        smallest = right;
      }
      if (smallest === i) break;

      [this.items[i], this.items[smallest]] = [this.items[smallest], this.items[i]];
      i = smallest;
    }
  }
}
