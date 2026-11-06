import { describe, expect, it } from 'vitest';
import { usePlanningRanks } from '@/composables/usePlanningRanks.js';

const { planningRanks, viewRanks, byRank } = usePlanningRanks();

// Rows are written as 'A:1024' for a ranked row and 'A:-' for a row with no rank, in planning order.
const rows = (...specs) =>
  specs.map((spec) => {
    const [code, rank] = spec.split(':');
    return { code, rank: rank === '-' ? undefined : Number(rank) };
  });

describe('planningRanks', () => {
  it('puts a row at the midpoint between its neighbours', () => {
    expect(planningRanks(rows('A:1024', 'B:2048', 'C:3072'), 'C', 1)).toEqual({ C: 1536 });
  });

  it('puts a row above the first at half the first rank', () => {
    expect(planningRanks(rows('A:1024', 'B:2048'), 'B', 0)).toEqual({ B: 512 });
  });

  it('puts a row after the last ranked row one step further', () => {
    expect(planningRanks(rows('A:1024', 'B:2048', 'C:3072'), 'A', 2)).toEqual({ A: 4096 });
  });

  it('ranks the unranked rows above a drop among unranked rows', () => {
    expect(planningRanks(rows('A:-', 'B:-', 'C:-', 'D:-'), 'D', 2)).toEqual({ A: 1024, B: 2048, D: 3072 });
  });

  it('drops between two ranked rows when unranked rows follow', () => {
    expect(planningRanks(rows('A:1024', 'B:2048', 'C:-', 'D:-'), 'D', 1)).toEqual({ D: 1536 });
  });

  it('ranks the unranked rows above a drop past them and leaves the ones below', () => {
    expect(planningRanks(rows('A:1024', 'B:2048', 'C:-', 'D:-', 'E:-'), 'E', 3)).toEqual({ C: 3072, E: 4096 });
  });

  it('renumbers the group when there is no room', () => {
    expect(planningRanks(rows('A:1', 'B:2', 'C:3'), 'C', 1)).toEqual({ A: 1024, C: 2048, B: 3072 });
  });

  it('renumbers the group when there is no room for an unranked mover', () => {
    expect(planningRanks(rows('A:1', 'B:2', 'C:-'), 'C', 1)).toEqual({ A: 1024, C: 2048, B: 3072 });
  });

  it('leaves an unranked tail alone when it renumbers', () => {
    expect(planningRanks(rows('A:5', 'B:6', 'C:7', 'D:-', 'E:-'), 'E', 1)).toEqual({
      A: 1024,
      E: 2048,
      B: 3072,
      C: 4096,
    });
  });

  it('changes nothing for the place a row already has', () => {
    expect(planningRanks(rows('A:1024', 'B:2048', 'C:3072'), 'B', 1)).toEqual({});
    expect(planningRanks(rows('A:-', 'B:-'), 'B', 1)).toEqual({});
  });

  it('clamps a position past the end', () => {
    expect(planningRanks(rows('A:1024', 'B:2048'), 'A', 99)).toEqual({ A: 3072 });
  });

  it('renumbers equal ranks and leaves out the rows whose rank holds', () => {
    expect(planningRanks(rows('A:1024', 'B:1024', 'C:2048'), 'C', 1)).toEqual({ B: 3072 });
  });

  it('renumbers the neighbours of a crowded gap and leaves the mover its rank', () => {
    expect(planningRanks(rows('A:1024', 'B:2048', 'C:2049', 'D:3072'), 'D', 2)).toEqual({ C: 4096 });
  });

  it('ranks a row coming from another group', () => {
    expect(planningRanks(rows('A:1024', 'B:2048'), 'X', 1)).toEqual({ X: 1536 });
  });

  it('ranks a row put into an empty group', () => {
    expect(planningRanks([], 'X', 0)).toEqual({ X: 1024 });
  });

  it('ranks the rows above a row put into an unranked group', () => {
    expect(planningRanks(rows('A:-', 'B:-'), 'X', 1)).toEqual({ A: 1024, X: 2048 });
  });
});

describe('planningRanks respacing', () => {
  it('renumbers only a local window around the spot', () => {
    expect(planningRanks(rows('A:1000', 'B:1001', 'C:3000', 'D:9000'), 'C', 1)).toEqual({ A: 2250, C: 4500, B: 6750 });
  });

  it('opens at the top when the window reaches the first row', () => {
    expect(planningRanks(rows('A:1', 'B:2'), 'B', 0)).toEqual({ B: 1024, A: 2048 });
  });

  it('moves a row past a neighbour that leaves a whole number free', () => {
    expect(planningRanks(rows('A:1024', 'B:1025'), 'A', 1)).toEqual({ A: 2049 });
  });

  it('ranks the unranked tail only as far as the window needs', () => {
    expect(planningRanks(rows('A:5', 'B:6', 'C:-'), 'C', 1)).toEqual({ A: 1024, C: 2048, B: 3072 });
  });
});

describe('viewRanks', () => {
  const all = rows('A:1024', 'B:2048', 'C:3072', 'D:4096');

  it('places a row right before the view member now at the position', () => {
    expect(viewRanks(all, ['A', 'C'], 'D', 1)).toEqual({ D: 2560 });
  });

  it('places a row right after the last view member', () => {
    expect(viewRanks(all, ['B', 'C'], 'A', 2)).toEqual({ A: 3584 });
  });

  it('clamps a position past the end', () => {
    expect(viewRanks(all, ['B', 'C'], 'A', 99)).toEqual({ A: 3584 });
  });

  it('changes nothing for the place the row already has in the whole order', () => {
    expect(viewRanks(all, ['A', 'C'], 'D', 2)).toEqual({});
  });

  it('changes nothing for the place the row already has in the view', () => {
    expect(viewRanks(all, ['A', 'C', 'D'], 'D', 2)).toEqual({});
  });

  it('changes nothing for an empty view', () => {
    expect(viewRanks(all, [], 'A', 0)).toEqual({});
  });

  it('changes nothing when every view member already precedes the row', () => {
    expect(viewRanks(all, ['A', 'B'], 'D', 2)).toEqual({});
  });

  it('keeps another view ticket between the neighbours', () => {
    expect(viewRanks(all, ['A', 'C'], 'C', 1)).toEqual({});
  });

  it('places a ticket of another view after the last member', () => {
    expect(viewRanks(all, ['A', 'C'], 'B', 2)).toEqual({ B: 3584 });
  });

  it('ranks a new ticket in an empty view at the end', () => {
    expect(viewRanks(all, [], 'X', 0)).toEqual({ X: 5120 });
  });

  it('ranks the unranked rows above the spot', () => {
    expect(viewRanks(rows('A:-', 'B:-', 'C:-'), ['A', 'B', 'C'], 'C', 1)).toEqual({ A: 1024, C: 2048 });
  });
});

describe('byRank', () => {
  it('orders ranked tickets by rank, ties by numeric code, and unranked tickets last', () => {
    const list = [
      { code: 'ABC-0010', rank: 1024 },
      { code: 'ABC-0003' },
      { code: 'ABC-0002', rank: 1024 },
      { code: 'ABC-0001' },
    ];
    expect(list.sort(byRank).map((t) => t.code)).toEqual(['ABC-0002', 'ABC-0010', 'ABC-0001', 'ABC-0003']);
  });
});
