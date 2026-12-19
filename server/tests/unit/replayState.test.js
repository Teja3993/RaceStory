import { describe, it, expect } from 'vitest';
import {
  findLatestIndexAtOrBefore,
  buildReplayStateAt,
} from '../../src/shared/algorithms/replayState.js';

describe('replayState (binary search & deterministic reconstruction)', () => {
  it('handles empty, before-start, exact-match, between-samples and after-end lookups', () => {
    expect(findLatestIndexAtOrBefore([], 100)).toBe(-1);

    const track = [
      { timestampMs: 1000, position: 2 },
      { timestampMs: 2000, position: 1 },
      { timestampMs: 3000, position: 1 },
    ];

    expect(findLatestIndexAtOrBefore(track, 500)).toBe(-1);
    expect(findLatestIndexAtOrBefore(track, 1000)).toBe(0);
    expect(findLatestIndexAtOrBefore(track, 1500)).toBe(0);
    expect(findLatestIndexAtOrBefore(track, 2000)).toBe(1);
    expect(findLatestIndexAtOrBefore(track, 9999)).toBe(2);
  });

  it('falls back to startingGrid when no position sample exists yet and sorts deterministically', () => {
    const drivers = [
      { driverNumber: 44, nameAcronym: 'HAM' },
      { driverNumber: 1, nameAcronym: 'VER' },
      { driverNumber: 16, nameAcronym: 'LEC' },
    ];

    const state = buildReplayStateAt({
      targetMs: 500,
      drivers,
      startingGrid: [
        { driverNumber: 1, gridPosition: 1 },
        { driverNumber: 44, gridPosition: 2 },
        // Driver 16 intentionally missing grid
      ],
      positionsByDriver: {
        1: [{ timestampMs: 1000, position: 2 }],
        44: [{ timestampMs: 1000, position: 1 }],
      },
      intervalsByDriver: {},
      events: [{ id: 'ev1', timestampMs: 400, title: 'Lights out' }],
    });

    expect(state.standings.map((r) => [r.driverNumber, r.position, r.source])).toEqual([
      [1, 1, 'grid'],
      [44, 2, 'grid'],
      [16, null, 'unknown'],
    ]);
    expect(state.recentEvents.map((e) => e.id)).toEqual(['ev1']);
    expect(state.activeEventCount).toBe(1);
  });

  it('updates standings and positionsGained cleanly after an overtake timestamp', () => {
    const state = buildReplayStateAt({
      targetMs: 2500,
      drivers: [
        { driverNumber: 1, nameAcronym: 'VER' },
        { driverNumber: 44, nameAcronym: 'HAM' },
      ],
      startingGrid: [
        { driverNumber: 1, gridPosition: 1 },
        { driverNumber: 44, gridPosition: 2 },
      ],
      positionsByDriver: {
        1: [
          { timestampMs: 1000, position: 1 },
          { timestampMs: 2000, position: 2 },
        ],
        44: [
          { timestampMs: 1000, position: 2 },
          { timestampMs: 2000, position: 1 },
        ],
      },
      intervalsByDriver: {
        1: [{ timestampMs: 2000, gapToLeader: 0.612, interval: 0.612 }],
        44: [{ timestampMs: 2000, gapToLeader: 0, interval: null }],
      },
      events: [],
    });

    expect(state.standings[0].driverNumber).toBe(44);
    expect(state.standings[0].positionsGained).toBe(1);
    expect(state.standings[1].driverNumber).toBe(1);
    expect(state.standings[1].positionsGained).toBe(-1);
    expect(state.standings[1].gapToLeader).toBe(0.612);
  });
});
