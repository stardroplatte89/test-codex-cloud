import { createHash } from 'node:crypto';
import { createMatch, createSchedule, openRound, policies, resolvePolicy, settleLabor, settleSpending } from './rules.js';
import type { Match, Policy, Promise } from './rules.js';
import { choosePlan, choosePolicy, decisionView, defaultStrategy, planPromises } from './strategy.js';
import type { Profile, Strategy } from './strategy.js';

export interface SimulationOptions {
  count: number;
  seed: string;
  strategies?: readonly Strategy[];
  profiles?: readonly Profile[];
  onDecision?: (id: number, milliseconds: number) => void;
}

/** Sequential public commitments, simultaneous private submissions, and authoritative settlement. */
export function simulate({ count, seed, strategies, profiles, onDecision }: SimulationOptions): Match {
  let match = createMatch(count);
  const schedule = createSchedule(seed);
  const profile = (id: number) => profiles?.[id] ?? ((id + schedule.profileOffset) % 4) as Profile;
  const strategy = (id: number) => strategies?.[id] ?? defaultStrategy;
  function decide<T>(id: number, action: () => T): T {
    if (!onDecision) return action();
    const start = performance.now();
    const result = action();
    onDecision(id, performance.now() - start);
    return result;
  }
  let nextPolicy: Policy | undefined;
  while (!match.outcome) {
    const number = match.board.round + 1;
    const tie = schedule.tie(number);
    let round = openRound(match, schedule.forecast(number), nextPolicy);
    const promises = new Map<number, Promise[]>();
    for (let turn = 0; turn < 2 * count; turn++) {
      const id = turn % count;
      const view = decisionView({ ...round, promises: [...promises.values()].flat() }, id);
      promises.set(id, planPromises(view, decide(id, () => choosePlan(view, profile(id), strategy(id)))));
    }
    round.promises = [...promises.values()].flat();
    const views = round.players.map(player => decisionView(round, player.id));
    const proposals = views.map((view, id) => decide(id, () => choosePolicy(view, profile(id), strategy(id), policies, 'propose')));
    const candidates = policies.filter(policy => proposals.includes(policy));
    const votes = views.map((view, id) => decide(id, () => choosePolicy(view, profile(id), strategy(id), candidates, 'vote')));
    const decision = resolvePolicy(round, proposals, votes);
    round = decision.round;
    nextPolicy = decision.policy;

    const labor = round.players.map(({ id }) => decide(id, () => choosePlan(decisionView(round, id), profile(id), strategy(id))).labor);
    round = settleLabor(round, labor, tie);
    const spending = round.players.map(({ id }) => decide(id, () => choosePlan(decisionView(round, id), profile(id), strategy(id))).spending);
    match = settleSpending(round, spending, tie);
  }
  return match;
}

export function panelSeed(count: number, rotation: number, index: number): string {
  const scenario = `baseline-mixed-n${String(count).padStart(2, '0')}`;
  const seatMap = `rotate-${String(rotation).padStart(2, '0')}`;
  return createHash('sha256').update(`game-system-design-v2|${scenario}|${seatMap}|${index}`)
    .digest().readBigUInt64BE().toString();
}

export interface Evaluation {
  strategy: Strategy;
  pairs: number;
  baselineWins: number;
  challengerWins: number;
  baselineCollapses: number;
  challengerCollapses: number;
  winDelta: number;
  collapseDelta: number;
  meetsThreshold: boolean;
  challengerMsPerMatch: number;
  baselineMsPerMatch: number;
  challengerMsPerDecision: number;
  baselineMsPerDecision: number;
}

export const comparisonStrategies = ['common', 'lookahead', 'adaptive'] as const;
type Challenger = typeof comparisonStrategies[number];

export function compareStrategies(first: number, last: number, strategies: readonly Challenger[] = comparisonStrategies,
  counts: readonly number[] = [5, 6, 8, 10]): Evaluation[] {
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first || last > 2000 ||
    (first <= 1000 && last > 1000)) {
    throw new RangeError('Choose an index range within one seed panel (1–1000 or 1001–2000).');
  }

  let pairs = 0;
  let baselineWins = 0;
  let baselineCollapses = 0;
  let baselineMs = 0;
  let baselineDecisionMs = 0;
  let baselineDecisions = 0;
  const result = strategies.map(strategy => ({ strategy, wins: 0, collapses: 0, ms: 0, decisionMs: 0, decisions: 0 }));
  for (const count of counts) {
    for (let rotation = 0; rotation < count; rotation++) {
      const profiles = Array.from({ length: count }, (_, id) => (((id - rotation + count) % count) % 4) as Profile);
      for (let index = first; index <= last; index++) {
        const seat = (rotation + index - 1) % count;
        const options = { count, seed: panelSeed(count, rotation, index), profiles };
        const original = Array<Strategy>(count).fill('baseline');
        let start = performance.now();
        const control = simulate({ ...options, strategies: original, onDecision(id, duration) {
          if (id === seat) {
            baselineDecisionMs += duration;
            baselineDecisions++;
          }
        } });
        baselineMs += performance.now() - start;
        baselineWins += Number(control.outcome!.leaders.includes(seat));
        baselineCollapses += Number(control.outcome!.kind === 'collapse');
        pairs++;
        for (const row of result) {
          const challenger = [...original];
          challenger[seat] = row.strategy;
          start = performance.now();
          const game = simulate({ ...options, strategies: challenger, onDecision(id, duration) {
            if (id === seat) {
              row.decisionMs += duration;
              row.decisions++;
            }
          } });
          row.ms += performance.now() - start;
          row.wins += Number(game.outcome!.leaders.includes(seat));
          row.collapses += Number(game.outcome!.kind === 'collapse');
        }
      }
    }
  }
  return result.map(row => {
    const winDelta = (row.wins - baselineWins) / pairs;
    const collapseDelta = (row.collapses - baselineCollapses) / pairs;
    return {
      strategy: row.strategy, pairs, baselineWins, challengerWins: row.wins, baselineCollapses,
      challengerCollapses: row.collapses, winDelta, collapseDelta,
      meetsThreshold: winDelta >= 0.05 && collapseDelta <= 0.05,
      challengerMsPerMatch: row.ms / pairs, baselineMsPerMatch: baselineMs / pairs,
      challengerMsPerDecision: row.decisionMs / row.decisions, baselineMsPerDecision: baselineDecisionMs / baselineDecisions,
    };
  });
}
