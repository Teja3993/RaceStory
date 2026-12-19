import { MinHeap } from './minHeap.js';

export function scoreTimelineEvent(event) {
  let score = 0;
  const reasons = [];

  if (event.type === 'race_control') {
    if (event.flag === 'RED') {
      score += 100;
      reasons.push('Red flag stoppage');
    } else if (event.category === 'SafetyCar') {
      score += 85;
      reasons.push('Safety car / VSC period');
    } else if (event.flag === 'DOUBLE YELLOW') {
      score += 60;
      reasons.push('Double yellow flag');
    } else if (event.flag === 'YELLOW') {
      score += 35;
      reasons.push('Yellow flag');
    } else {
      score += 10;
      reasons.push('Race control notice');
    }
  } else if (event.type === 'overtake') {
    score += 25;
    reasons.push('Recorded position exchange');
    const pos = event.meta?.position;
    if (typeof pos === 'number' && pos <= 3) {
      score += 35;
      reasons.push(`Podium battle (P${pos})`);
    } else if (typeof pos === 'number' && pos <= 5) {
      score += 20;
      reasons.push(`Top-5 battle (P${pos})`);
    } else if (typeof pos === 'number' && pos <= 10) {
      score += 10;
      reasons.push(`Points battle (P${pos})`);
    }
  } else if (event.type === 'pit') {
    score += 15;
    reasons.push('Pit stop');
    const lane = event.meta?.laneDuration ?? event.meta?.pitDuration;
    if (typeof lane === 'number' && lane >= 30) {
      score += 20;
      reasons.push(`Extended pit lane time (${lane.toFixed(1)}s)`);
    }
  } else if (event.type === 'stint') {
    score += 5;
    reasons.push('Tyre stint transition');
  }

  return { score, reasons };
}

/**
 * Selects the top K notable moments from normalized timeline events using a bounded Min-Heap.
 * Complexity: O(N log K).
 */
export function rankNotableMoments(events = [], limit = 8) {
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 8;
  if (!Array.isArray(events) || events.length === 0 || safeLimit === 0) {
    return [];
  }

  // Min-heap ordered so the lowest-scoring (or latest-timestamp on tie) candidate is popped first
  const heap = new MinHeap((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    return (b.timestampMs ?? 0) - (a.timestampMs ?? 0);
  });

  for (const event of events) {
    if (!event || !Number.isFinite(event.timestampMs)) continue;
    const { score, reasons } = scoreTimelineEvent(event);
    const candidate = { ...event, score, reasons };

    if (heap.size < safeLimit) {
      heap.push(candidate);
    } else if (heap.peek().score < candidate.score || (heap.peek().score === candidate.score && candidate.timestampMs < heap.peek().timestampMs)) {
      heap.pop();
      heap.push(candidate);
    }
  }

  const top = [];
  while (heap.size > 0) {
    top.push(heap.pop());
  }

  // Return highest score first, breaking ties chronologically
  return top.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.timestampMs - b.timestampMs;
  });
}
