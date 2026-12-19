import { MinHeap } from './minHeap.js';

const TYPE_PRIORITY = Object.freeze({
  race_control: 1,
  pit: 2,
  overtake: 3,
  stint: 4,
});

function compareNodes(a, b) {
  if (a.event.timestampMs !== b.event.timestampMs) {
    return a.event.timestampMs - b.event.timestampMs;
  }
  const prioA = TYPE_PRIORITY[a.event.type] ?? 99;
  const prioB = TYPE_PRIORITY[b.event.type] ?? 99;
  if (prioA !== prioB) {
    return prioA - prioB;
  }
  if (a.streamIndex !== b.streamIndex) {
    return a.streamIndex - b.streamIndex;
  }
  return a.itemIndex - b.itemIndex;
}

/**
 * Merges multiple sorted event streams using a Min-Heap in O(N log K).
 * Each stream is pre-sorted defensively in case upstream OpenF1 rows arrive out of order.
 */
export function mergeEventStreams(streams = []) {
  const heap = new MinHeap(compareNodes);
  const prepared = [];

  for (let s = 0; s < streams.length; s += 1) {
    const clean = (streams[s] ?? [])
      .filter((e) => e && Number.isFinite(e.timestampMs))
      .sort((a, b) => a.timestampMs - b.timestampMs);

    prepared.push(clean);
    if (clean.length > 0) {
      heap.push({ event: clean[0], streamIndex: s, itemIndex: 0 });
    }
  }

  const merged = [];
  while (heap.size > 0) {
    const { event, streamIndex, itemIndex } = heap.pop();
    merged.push(event);

    const nextIndex = itemIndex + 1;
    if (nextIndex < prepared[streamIndex].length) {
      heap.push({
        event: prepared[streamIndex][nextIndex],
        streamIndex,
        itemIndex: nextIndex,
      });
    }
  }

  return merged;
}
