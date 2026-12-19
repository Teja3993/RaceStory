import { describe, it, expect } from 'vitest';
import {
  normalizeLap,
  calculateRollingLapPace,
  compareDriverLaps,
} from '../../src/shared/algorithms/compareDriverLaps.js';

describe('compareDriverLaps & lap normalization', () => {
  it('tags exclusion reasons for null durations, pit-out laps and missing sectors', () => {
    expect(normalizeLap({ lap_number: 1, lap_duration: null }).excludedReason).toBe('null_duration');
    expect(
      normalizeLap({
        lap_number: 14,
        lap_duration: 102.5,
        duration_sector_1: 30,
        duration_sector_2: 35,
        duration_sector_3: 37.5,
        is_pit_out_lap: true,
      }).excludedReason,
    ).toBe('pit_out_lap');
    expect(
      normalizeLap({
        lap_number: 2,
        lap_duration: 90.0,
        duration_sector_1: 30,
        duration_sector_2: null,
        duration_sector_3: 30,
      }).excludedReason,
    ).toBe('incomplete_sector');
  });

  it('computes rolling pace over clean laps only', () => {
    const laps = [
      normalizeLap({ lap_number: 1, lap_duration: 90, duration_sector_1: 30, duration_sector_2: 30, duration_sector_3: 30 }),
      normalizeLap({ lap_number: 2, lap_duration: null }), // excluded
      normalizeLap({ lap_number: 3, lap_duration: 92, duration_sector_1: 30, duration_sector_2: 31, duration_sector_3: 31 }),
      normalizeLap({ lap_number: 4, lap_duration: 94, duration_sector_1: 31, duration_sector_2: 31, duration_sector_3: 32 }),
    ];

    const rolling = calculateRollingLapPace(laps, 2);
    expect(rolling).toEqual([
      { lapNumber: 1, lapDuration: 90, rollingPace: 90 },
      { lapNumber: 3, lapDuration: 92, rollingPace: 91 },
      { lapNumber: 4, lapDuration: 94, rollingPace: 93 },
    ]);
  });

  it('aligns unequal lap arrays and computes delta only when both laps are clean', () => {
    const lapsA = [
      normalizeLap({ lap_number: 1, lap_duration: 90.0, duration_sector_1: 30, duration_sector_2: 30, duration_sector_3: 30 }),
      normalizeLap({ lap_number: 2, lap_duration: 91.5, duration_sector_1: 30, duration_sector_2: 30, duration_sector_3: 31.5 }),
    ];
    const lapsB = [
      normalizeLap({ lap_number: 1, lap_duration: 90.5, duration_sector_1: 30, duration_sector_2: 30, duration_sector_3: 30.5 }),
      // Lap 2 missing for Driver B
    ];

    const result = compareDriverLaps(lapsA, lapsB, { rollingWindow: 3 });
    expect(result.sharedCleanLaps).toBe(1);
    expect(result.series[0].delta).toBe(-0.5);
    expect(result.series[1].delta).toBeNull();
    expect(result.series[1].driverBExcluded).toBe('missing_lap');
  });
});
