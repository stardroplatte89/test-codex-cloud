import { describe, expect, it } from 'vitest';
import {
  choosePlan, choosePolicy, createMatch, createSchedule, decisionView, fulfillment, meetingLine, noLabor,
  noSpending, openRound, panelSeed, recordSubmission, resolvePolicy, settleLabor, settleSpending, simulate,
  validLabor, validSpending,
} from './index.js';
import type { Labor, Promise, Round, Spending, Task } from './index.js';

const tie = (_domain: string, id: number) => id;
const repair: Task = {
  id: 1, kind: 'repair', deadline: 12, failureDamage: 15, laborCost: 2, minimumWorkers: 3,
  labor: 1, materials: 0, laborRequired: 1, materialsRequired: 3,
};

function finalRound(stability: number, tasks: Task[] = []): Round {
  const match = createMatch(5);
  match.board.round = 11;
  const round = openRound(match, { regrowth: 0.25 });
  round.board.stability = stability;
  round.board.tasks = tasks;
  round.players[0] = { ...round.players[0], food: 4, materials: 3, project: { food: 22, materials: 14 } };
  return round;
}

describe('authoritative round settlement', () => {
  it('applies the first event without regrowth and keeps the last legal edit', () => {
    const round = openRound(createMatch(6), { event: 'cold', regrowth: 0.35 });
    expect(round.board.stock.food).toBe(60);
    expect(round.players[0]).toMatchObject({ food: 0, ap: 6, shortage: 0 });
    const valid: Labor = { foodAp: 3, materialAp: 1, tasks: [round.board.tasks[0].id] };
    const invalid: Labor = { ...valid, foodAp: 9 };
    expect(recordSubmission(valid, invalid, action => validLabor(round.board, round.players[0], action))).toBe(valid);
  });

  it('charges policy costs only to sponsors of the adopted proposal', () => {
    const round = openRound(createMatch(5), { regrowth: 0.25 });
    const decision = resolvePolicy(round, ['limit-materials', 'pause-project', 'limit-materials'],
      ['limit-materials', 'limit-materials', 'limit-materials']);
    expect(decision.policy).toBe('limit-materials');
    expect(decision.round.players.map(player => player.ap)).toEqual([5, 6, 5, 6, 6]);
    expect(decision.round.board.policy).toBeUndefined();
  });

  it('allocates only the remaining contribution and preserves the unaccepted portion', () => {
    const round = finalRound(90, [{ ...repair, materialsRequired: 4 }]);
    round.players[0].materials = 6;
    round.players[1].materials = 2;
    round.promises = [{ player: 0, task: 1, labor: false, materials: 6 }];
    const result = settleSpending(settleLabor(round, [], tie),
      [{ ...noSpending, publicMaterials: { 1: 6 } }, { ...noSpending, publicMaterials: { 1: 2 } }], tie);
    expect(result.players.slice(0, 2).map(player => player.materials)).toEqual([3, 1]);
    expect(result.report?.completed).toEqual([1]);
    expect(result.history.find(entry => entry.player === 0)).toMatchObject({ materialSpent: 3, materials: undefined });
  });

  it('prioritizes collapse over project completion and supports joint wins', () => {
    const completion: Spending = { ...noSpending, project: { food: 4, materials: 2 } };
    const collapse = settleSpending(settleLabor(finalRound(10, [repair]), [], tie), [completion], tie);
    expect(collapse.outcome).toEqual({ kind: 'collapse', leaders: [] });
    const shared = finalRound(90);
    shared.players[1] = { ...shared.players[0], id: 1 };
    const result = settleSpending(settleLabor(shared, [], tie), [completion, completion], tie);
    expect(result.outcome).toEqual({ kind: 'complete', leaders: [0, 1] });
  });

  it('keeps tied unfinished leaders in first place and skips to the next rank', () => {
    const round = finalRound(90);
    round.players[1] = { ...round.players[0], id: 1 };
    const result = settleSpending(settleLabor(round, [], tie), [], tie);
    expect(result.outcome).toMatchObject({ kind: 'ranked', leaders: [0, 1], standings: [
      { player: 0, rank: 1 }, { player: 1, rank: 1 }, { player: 2, rank: 3 },
      { player: 3, rank: 3 }, { player: 4, rank: 3 },
    ] });
  });
});

describe('situation-based AI', () => {
  it('finishes an available project across profiles when the community survives', () => {
    const round = settleLabor(finalRound(90), [], tie);
    const view = decisionView(round, 0);
    for (const profile of [0, 1, 2, 3] as const) {
      const action = choosePlan(view, profile, 'adaptive').spending;
      expect(action.project).toEqual({ food: 4, materials: 2 });
      expect(validSpending(round.board, round.players[0], action)).toBe(true);
    }
  });

  it('prioritizes a decisive repair over a project that would finish during collapse', () => {
    const round = settleLabor(finalRound(10, [{ ...repair, materialsRequired: 1 }]), [], tie);
    const view = decisionView(round, 0);
    for (const profile of [0, 1, 2, 3] as const) {
      const plan = choosePlan(view, profile, 'adaptive');
      expect(plan.spending.publicMaterials[1]).toBe(1);
      expect(settleSpending(round, [plan.spending], tie).outcome).toEqual({ kind: 'complete', leaders: [0] });
    }
    expect(choosePolicy(view, 0, 'adaptive', ['pause-project'], 'propose')).toBeUndefined();
  });

  it('keeps other players’ private inventory and interim labor out of the spending view', () => {
    const open = finalRound(90, [{ ...repair, labor: 0 }]);
    const before = settleLabor(open, [], tie);
    const after = settleLabor(open, [noLabor, { ...noLabor, tasks: [1] }, { ...noLabor, tasks: [1] },
      { ...noLabor, tasks: [1] }], tie);
    after.players[1] = { ...after.players[1], food: 100, materials: 11, ap: 2, shortage: 4 };
    expect(after.board.tasks[0].labor).toBe(1);
    expect(decisionView(before, 0)).toEqual(decisionView(after, 0));
    expect(choosePlan(decisionView(before, 0), 2, 'adaptive')).toEqual(choosePlan(decisionView(after, 0), 2, 'adaptive'));
  });

  it('estimates each promise channel from the latest three usable observations', () => {
    const history = [0, 1, undefined, 0.5, 1].map((materials, round) => ({
      round, player: 1, task: 1, labor: undefined, materials,
      laborSpent: 0, materialSpent: 0, laborOpportunity: 2, materialOpportunity: 3,
    }));
    expect(fulfillment(history, 1, 'materials')).toBeCloseTo(2.5 / 3);
    expect(fulfillment(history, 1, 'labor')).toBe(0.5);
  });

  it('gathers food for the next meal when no food is available after consumption', () => {
    const round = openRound(createMatch(5), { event: 'cold', regrowth: 0.25 });
    const plan = choosePlan(decisionView(round, 0), 2, 'adaptive');
    expect(plan.labor.foodAp).toBeGreaterThan(0);
  });

  it('falls back to public commitments when the language generator fails', async () => {
    const promises: Promise[] = [{ player: 0, task: 1, labor: true, materials: 2 }];
    await expect(meetingLine(promises, async received => {
      expect(received).toEqual(promises);
      throw new Error('unavailable');
    })).resolves.toContain('물자 2개');
  });

  it('reproduces a full match, using the same rules regardless of strategy', () => {
    const seed = panelSeed(5, 0, 1001);
    const options = { count: 5, seed, strategies: ['adaptive'] as const };
    expect(simulate(options)).toEqual(simulate(options));
    expect(createSchedule(seed).forecast(1).event).toBeDefined();
  }, 15_000);
});
