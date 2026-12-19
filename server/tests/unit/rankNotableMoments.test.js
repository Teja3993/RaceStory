import { describe, it, expect } from 'vitest';
import { rankNotableMoments } from '../../src/shared/algorithms/rankNotableMoments.js';

describe('rankNotableMoments (Top-K Min-Heap)', () => {
  it('returns empty array for empty input or zero limit', () => {
    expect(rankNotableMoments([], 5)).toEqual([]);
    expect(rankNotableMoments([{ id: '1', type: 'pit', timestampMs: 1000 }], 0)).toEqual([]);
  });

  it('ranks critical events ahead of lower-impact events and respects K limit', () => {
    const events = [
      { id: 'stint-1', type: 'stint', timestampMs: 1000 },
      { id: 'pit-1', type: 'pit', timestampMs: 2000, meta: { laneDuration: 24.0 } },
      { id: 'sc-1', type: 'race_control', category: 'SafetyCar', flag: null, timestampMs: 3000 },
      { id: 'ov-p2', type: 'overtake', timestampMs: 4000, meta: { position: 2 } },
      { id: 'red-1', type: 'race_control', category: 'Flag', flag: 'RED', timestampMs: 5000 },
    ];

    const top3 = rankNotableMoments(events, 3);
    expect(top3.map((m) => m.id)).toEqual(['red-1', 'sc-1', 'ov-p2']);
    expect(top3[0].reasons).toContain('Red flag stoppage');
    expect(top3[2].reasons).toContain('Podium battle (P2)');
  });

  it('breaks equal-score ties chronologically', () => {
    const events = [
      { id: 'yellow-late', type: 'race_control', category: 'Flag', flag: 'YELLOW', timestampMs: 5000 },
      { id: 'yellow-early', type: 'race_control', category: 'Flag', flag: 'YELLOW', timestampMs: 2000 },
      { id: 'yellow-mid', type: 'race_control', category: 'Flag', flag: 'YELLOW', timestampMs: 3000 },
    ];

    const top2 = rankNotableMoments(events, 2);
    expect(top2.map((m) => m.id)).toEqual(['yellow-early', 'yellow-mid']);
  });
});
