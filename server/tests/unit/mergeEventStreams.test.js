import { describe, it, expect } from 'vitest';
import { mergeEventStreams } from '../../src/shared/algorithms/mergeEventStreams.js';

describe('mergeEventStreams (Min-Heap K-way merge)', () => {
  it('merges unsorted streams in chronological order with deterministic tie-breaking', () => {
    const s1 = [
      { id: 'pit-late', type: 'pit', timestampMs: 3000 },
      { id: 'pit-tie', type: 'pit', timestampMs: 2000 },
    ];
    const s2 = [
      { id: 'rc-tie', type: 'race_control', timestampMs: 2000 },
      { id: 'rc-first', type: 'race_control', timestampMs: 1000 },
    ];
    const s3 = [{ id: 'stint-tie', type: 'stint', timestampMs: 2000 }];

    const merged = mergeEventStreams([s1, s2, s3]);
    expect(merged.map((e) => e.id)).toEqual([
      'rc-first',
      'rc-tie',     // priority 1
      'pit-tie',    // priority 2
      'stint-tie',  // priority 4
      'pit-late',
    ]);
  });

  it('drops entries with invalid timestamps and handles empty streams', () => {
    const merged = mergeEventStreams([
      [],
      [{ id: 'bad', type: 'pit', timestampMs: Number.NaN }],
      [{ id: 'ok', type: 'overtake', timestampMs: 500 }],
    ]);
    expect(merged.map((e) => e.id)).toEqual(['ok']);
  });
});
