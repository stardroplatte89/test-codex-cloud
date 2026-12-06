import {
  clamp, consumption, harvestFood, materialCap, matchDefaults, maxProjectPoints, noLabor,
  noSpending, openRound, policies, projectCap, projectGoal, projectPoints, settleLabor,
  settleSpending, validLabor,
} from './rules.js';
import type {
  Board, Labor, Match, Observation, Player, Policy, Promise, Resources, Round, Spending, Task,
} from './rules.js';

export type Strategy = 'baseline' | 'common' | 'lookahead' | 'adaptive';
export type Profile = 0 | 1 | 2 | 3;
export const defaultStrategy: Strategy = 'baseline';
export const profileWeights = [[4, 1, 2], [2, 2, 3], [1, 4, 0], [5, 1, 1]] as const;

export interface DecisionView {
  board: Board;
  self: Player;
  rivals: readonly { id: number; points: number }[];
  promises: readonly Promise[];
  history: readonly Observation[];
  phase: Round['phase'];
  ownLabor: Labor;
  beforeHarvest?: Player;
  nextPolicy?: Policy;
}

export interface Plan {
  labor: Labor;
  spending: Spending;
}

/** This is the only adapter from authoritative state to strategy input. */
export function decisionView(round: Round, id: number): DecisionView {
  const self = round.players[id];
  if (!self) throw new RangeError('Unknown player.');
  return {
    board: round.beforeLabor ?? round.board,
    self,
    rivals: round.players.filter(player => player.id !== id)
      .map(player => ({ id: player.id, points: projectPoints(player.project) })),
    promises: round.promises,
    history: round.history,
    phase: round.phase,
    ownLabor: round.labor?.[id] ?? noLabor,
    beforeHarvest: round.beforeHarvest?.[id],
    nextPolicy: round.nextPolicy,
  };
}

const emptyPlan: Plan = { labor: noLabor, spending: noSpending };
const tie = (_domain: string, id: number) => id;

function laborOptions(board: Board, self: Player): Labor[] {
  const available = board.tasks.filter(task => task.labor < task.laborRequired);
  const options: Labor[] = [];
  for (let mask = 0; mask < 2 ** available.length; mask++) {
    const selected = available.filter((_, i) => (mask & (1 << i)) !== 0);
    const budget = self.ap - selected.reduce((sum, task) => sum + task.laborCost, 0);
    const tasks = selected.map(task => task.id);
    const cap = Math.min(budget, materialCap - self.materials, board.policy === 'limit-materials' ? 1 : budget);
    for (let materialAp = 0; materialAp <= cap; materialAp++) {
      for (let foodAp = 0; foodAp <= budget - materialAp; foodAp++) {
        const action = { foodAp, materialAp, tasks };
        if (validLabor(board, self, action)) options.push(action);
      }
    }
  }
  return options;
}

function predictedHarvest(view: DecisionView, labor: Labor): Player {
  const { board, self, rivals } = view;
  const foodRequest = 2 * labor.foodAp;
  const foodOthers = 2 * Math.min(6, Math.ceil((consumption(board, board.round + 1) + 4) / 2)) * rivals.length;
  const materialsOthers = (board.policy === 'limit-materials' ? 1 : 2) * rivals.length;
  return {
    ...self,
    food: self.food + (foodRequest ? Math.floor(Math.min(foodRequest,
      board.stock.food * foodRequest / (foodRequest + foodOthers))) : 0),
    materials: self.materials + (labor.materialAp ? Math.floor(Math.min(labor.materialAp,
      board.stock.materials * labor.materialAp / (labor.materialAp + materialsOthers))) : 0),
  };
}

function* spendingOptions(board: Board, player: Player): Iterable<Spending> {
  const capFood = board.policy === 'pause-project' ? 0
    : Math.min(player.food, projectCap.food, projectGoal.food - player.project.food);
  const capMaterials = board.policy === 'pause-project' ? 0
    : Math.min(player.materials, projectCap.materials, projectGoal.materials - player.project.materials);
  const tasks = board.tasks.filter(task => task.materials < task.materialsRequired);
  const [first, second] = tasks;
  for (let materials = 0; materials <= capMaterials; materials++) {
    const budget = player.materials - materials;
    const capFirst = first ? Math.min(budget, first.materialsRequired - first.materials) : 0;
    for (let a = 0; a <= capFirst; a++) {
      const capSecond = second ? Math.min(budget - a, second.materialsRequired - second.materials) : 0;
      for (let b = 0; b <= capSecond; b++) {
        const publicMaterials: Record<number, number> = {};
        if (first && a) publicMaterials[first.id] = a;
        if (second && b) publicMaterials[second.id] = b;
        for (let food = 0; food <= capFood; food++) {
          yield { project: { food, materials }, publicMaterials };
        }
      }
    }
  }
}

function compareVector(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function addResources(a: Resources, b: Resources): Resources {
  return { food: a.food + b.food, materials: a.materials + b.materials };
}

function infrastructureGain(view: DecisionView): number {
  const horizon = Math.min(2, matchDefaults.maxRounds - view.board.round);
  if (!horizon) return 0;
  let standard = view.board.stock.food;
  let improved = standard;
  for (let i = 1; i <= horizon; i++) {
    const next = view.board.round + i;
    const event = i === 1 ? view.board.nextEvent : undefined;
    const state = event ? { kind: event, until: next + 1 }
      : view.board.state && view.board.state.until >= next ? view.board.state : undefined;
    const removed = event === 'contamination' ? 2 * (view.rivals.length + 1) : 0;
    const projected = { ...view.board, state, stock: { ...view.board.stock, food: Math.max(0, standard - removed) } };
    standard = harvestFood(projected, view.rivals.length + 1, 0.25);
    improved = harvestFood({
      ...projected, infrastructure: projected.infrastructure + 1,
      stock: { ...projected.stock, food: Math.max(0, improved - removed) },
    }, view.rivals.length + 1, 0.25);
  }
  return clamp((improved - standard) / ((view.rivals.length + 1) * horizon), 0, 1);
}

function historicRates(view: DecisionView, id: number, channel: 'labor' | 'materials'): number[] {
  const rounds = new Map<number, { actual: number; cap: number }>();
  for (const entry of view.history) {
    if (entry.player !== id) continue;
    const bucket = rounds.get(entry.round) ?? { actual: 0, cap: 0 };
    bucket.actual += channel === 'labor' ? entry.laborSpent : entry.materialSpent;
    bucket.cap += channel === 'labor' ? entry.laborOpportunity : entry.materialOpportunity;
    rounds.set(entry.round, bucket);
  }
  return [...rounds].sort(([a], [b]) => a - b).map(([, bucket]) => bucket)
    .filter(bucket => bucket.cap > 0).slice(-3).map(bucket => clamp(bucket.actual / bucket.cap, 0, 1));
}

function average(values: readonly number[]) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

interface Ranked {
  plan: Plan;
  terms: readonly [number, number, number];
  details: number[];
  vector: number[];
  score: number;
}

function rankCandidates(view: DecisionView, profile: Profile, baseline: boolean, maximum: number): Ranked[] {
  const { board, self } = view;
  const tasks = [...board.tasks].sort((a, b) => a.id - b.id);
  const nextMeal = board.round === matchDefaults.maxRounds ? 0 : consumption(board, board.round + 1);
  const risk = 1 + (100 - Math.max(0, board.stability)) / 100;
  const infra = infrastructureGain(view);
  const opponents = tasks.map(task => {
    const promises = view.promises.filter(promise => promise.task === task.id && promise.player !== self.id);
    return {
      labor: promises.filter(promise => promise.labor).length,
      materials: promises.reduce((sum, promise) => sum + promise.materials, 0),
    };
  });
  const channels = (['labor', 'materials'] as const).map(channel => {
    const mine = historicRates(view, self.id, channel);
    const others = view.rivals.map(player => historicRates(view, player.id, channel)).filter(values => values.length);
    return {
      mine, target: others.length ? average(others.map(average)) : 0,
      enabled: mine.length > 0 && others.length > 0,
      cap: tasks.reduce((sum, task) => sum + (channel === 'labor'
        ? (task.labor < task.laborRequired ? task.laborCost : 0) : task.materialsRequired - task.materials), 0),
    };
  });
  function marginal(task: Task, known: { labor: number; materials: number }, labor: number, materials: number) {
    function predict(workers: number, contribution: number) {
      const probability = Math.min(1, (workers / task.minimumWorkers) ** 2);
      const laborLeft = task.laborRequired - task.labor;
      const materialRate = task.materialsRequired
        ? Math.min(1, (task.materials + contribution) / task.materialsRequired) : 1;
      if (task.deadline === board.round) {
        return materialRate < 1 || laborLeft > 1 ? 0 : laborLeft === 1 ? probability : 1;
      }
      const workRate = task.laborRequired ? Math.min(1, (task.labor + probability) / task.laborRequired) : 1;
      if (!task.laborRequired) return materialRate;
      if (!task.materialsRequired) return workRate;
      return 0.5 * Math.min(workRate, materialRate) + 0.25 * (workRate + materialRate);
    }
    const fixedLabor = view.phase === 'spending' ? labor : 0;
    return Math.max(0, predict(known.labor + labor, known.materials + materials) -
      predict(known.labor + fixedLabor, known.materials));
  }
  function score(labor: Labor, player: Player, spending: Spending): Ranked {
    let avoid = 0;
    let restore = 0;
    let infrastructure = 0;
    let deadline = 0;
    let work = 0;
    let materials = 0;
    for (const [i, task] of tasks.entries()) {
      const joins = Number(labor.tasks.includes(task.id));
      const contribution = spending.publicMaterials[task.id] ?? 0;
      const delta = marginal(task, opponents[i], joins, contribution);
      if (task.deadline === board.round) deadline += delta;
      if (task.kind === 'repair') avoid += task.failureDamage * delta / 17;
      if (task.kind === 'restore') restore += Math.min(12, 100 - board.stability) * delta / 12;
      if (task.kind === 'infrastructure') infrastructure += infra * delta;
      work += joins * task.laborCost;
      materials += contribution;
    }
    const finalFood = player.food - spending.project.food;
    const food = (clamp(nextMeal - self.food, 0, 4) - clamp(nextMeal - finalFood, 0, 4)) / 4;
    const survival = 0.4 * clamp(avoid * risk, 0, 1) + 0.2 * clamp(restore * risk, 0, 1) +
      0.15 * clamp(infrastructure, 0, 1) + 0.25 * food;
    const progress = (projectPoints(addResources(self.project, spending.project)) -
      projectPoints(self.project)) / maxProjectPoints;
    const reciprocity = channels.reduce((sum, channel, i) => {
      if (!channel.enabled || channel.cap === 0) return sum;
      const before = average(channel.mine);
      const candidate = clamp((i === 0 ? work : materials) / channel.cap, 0, 1);
      const after = average([...channel.mine.slice(-2), candidate]);
      return sum + Math.max(0, Math.abs(channel.target - before) - Math.abs(channel.target - after));
    }, 0) / Math.max(1, channels.filter(channel => channel.cap > 0).length);
    const common = 3 * survival + 2 * progress + reciprocity;
    const [s, p, r] = profileWeights[profile];
    return {
      plan: { labor, spending }, terms: [survival, progress, reciprocity],
      score: baseline ? s * survival + p * progress + r * reciprocity : common,
      details: [Math.min(nextMeal, finalFood), deadline, progress, player.materials - self.materials,
        self.ap - labor.foodAp - labor.materialAp - work],
      vector: [labor.foodAp, labor.materialAp, ...tasks.map(task => Number(labor.tasks.includes(task.id))),
        spending.project.food, spending.project.materials, ...tasks.map(task => spending.publicMaterials[task.id] ?? 0)],
    };
  }
  const ranked: Ranked[] = [];
  const repairOptions: Ranked[] = [];
  for (const labor of view.phase === 'labor' ? laborOptions(board, self) : [view.ownLabor]) {
    const player = view.phase === 'labor' ? predictedHarvest(view, labor) : self;
    for (const spending of spendingOptions(board, player)) {
      const candidate = score(labor, player, spending);
      if (maximum > 1) {
        const target = tasks.find(task => task.deadline === board.round &&
          (candidate.plan.labor.tasks.includes(task.id) || spending.publicMaterials[task.id]));
        if (target) {
          const key = Number(labor.tasks.includes(target.id)) * 2 + Number(Boolean(spending.publicMaterials[target.id]));
          if (!repairOptions[key] || ordered(candidate, repairOptions[key]) < 0) repairOptions[key] = candidate;
        }
      }
      const last = ranked.at(-1);
      if (ranked.length === maximum && ordered(last!, candidate) <= 0) continue;
      let index = ranked.findIndex(other => ordered(candidate, other) < 0);
      if (index < 0) index = ranked.length;
      ranked.splice(index, 0, candidate);
      if (ranked.length > maximum) ranked.pop();
    }
  }
  // Keep a representative of otherwise pruned deadline interventions for scenario evaluation.
  return [...new Set([...ranked.slice(0, maximum - repairOptions.filter(Boolean).length),
    ...repairOptions.filter(Boolean), ...ranked])].slice(0, maximum);
}

function ordered(a: Ranked, b: Ranked): number {
  return Math.round(b.score * 1e6) - Math.round(a.score * 1e6) ||
    compareVector(b.details, a.details) || compareVector(a.vector, b.vector);
}

function promisesFor(view: DecisionView, id: number) {
  return view.promises.filter(promise => promise.player === id);
}

export function fulfillment(history: readonly Observation[], id: number, channel: 'labor' | 'materials'): number {
  const values = history.filter(entry => entry.player === id).map(entry => entry[channel])
    .filter((rate): rate is number => rate !== undefined).slice(-3);
  return values.length ? average(values) : 0.5;
}

interface Scenario { weight: number; mode: 'fulfilled' | 'observed' | 'low' }

const scenarios: readonly Scenario[] = [
  { weight: 0.25, mode: 'fulfilled' },
  { weight: 0.50, mode: 'observed' },
  { weight: 0.25, mode: 'low' },
];
type Tendencies = ReadonlyMap<number, { labor: number; materials: number }>;

function modeledRates(view: DecisionView, scenario: Scenario): Tendencies {
  return new Map(view.rivals.map(({ id }) => {
    if (scenario.mode === 'fulfilled') return [id, { labor: 1, materials: 1 }];
    const scale = scenario.mode === 'low' ? 0.5 : 1;
    return [id, { labor: scale * fulfillment(view.history, id, 'labor'),
      materials: scale * fulfillment(view.history, id, 'materials') }];
  }));
}

const projectByPoints = new Map<number, Resources>();
for (let food = 0; food <= projectGoal.food; food++) {
  for (let materials = 0; materials <= projectGoal.materials; materials++) {
    const project = { food, materials };
    const points = projectPoints(project);
    const known = projectByPoints.get(points);
    if (!known || project.materials < known.materials) projectByPoints.set(points, project);
  }
}

function modelPlayers(view: DecisionView): Player[] {
  return [
    view.beforeHarvest ?? view.self,
    ...view.rivals.map(({ id, points }) => ({
      id, project: projectByPoints.get(points) ?? { food: 0, materials: 0 },
      food: view.board.round === 1 ? Math.max(0, 3 - consumption(view.board)) : 1,
      materials: view.board.round === 1 ? 0 : 2, ap: 6, shortage: 0,
    })),
  ].sort((a, b) => a.id - b.id);
}

function orderedTasks(board: Board) {
  return [...board.tasks].sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity) || a.id - b.id);
}

/** Simulates a plausible rival action from public observations, without accessing the live rival. */
function modelLabor(board: Board, player: Player, promises: readonly Promise[], propensity: number): Labor {
  let ap = player.ap;
  const tasks: number[] = [];
  const committed = orderedTasks(board)
    .filter(task => task.labor < task.laborRequired && promises.some(promise => promise.task === task.id && promise.labor));
  if (committed.length && propensity > 0) {
    for (const task of committed) {
      // Spread fractional attendance across seats, rotated by round and task.
      const slot = ((player.id * 37 + board.round * 19 + task.id * 29) % 100) / 100;
      if (slot < propensity && ap >= task.laborCost) {
        tasks.push(task.id);
        ap -= task.laborCost;
      }
    }
  }
  const foodAp = Math.min(ap, Math.max(0, Math.ceil((consumption(board, board.round + 1) + 2 - player.food) / 2)));
  const materialAp = Math.min(ap - foodAp, materialCap - player.materials, board.policy === 'limit-materials' ? 1 : 6);
  return { foodAp, materialAp, tasks };
}

function modelSpending(board: Board, player: Player, promises: readonly Promise[], propensity: number): Spending {
  const publicMaterials: Record<number, number> = {};
  let available = player.materials;
  for (const task of orderedTasks(board)) {
    const pledged = promises.find(promise => promise.task === task.id)?.materials ?? 0;
    const qty = Math.min(available, task.materialsRequired - task.materials, Math.floor(pledged * propensity));
    if (qty > 0) publicMaterials[task.id] = qty;
    available -= qty;
  }
  return {
    publicMaterials,
    project: board.policy === 'pause-project' ? { ...noSpending.project } : {
      food: Math.min(Math.max(0, player.food - (board.round === 12 ? 0 : consumption(board, board.round + 1))),
        projectCap.food, projectGoal.food - player.project.food),
      materials: Math.min(available, projectCap.materials, projectGoal.materials - player.project.materials),
    },
  };
}

function outcomeValue(match: Match, id: number): number | undefined {
  if (!match.outcome) return undefined;
  return Number(match.outcome.leaders.includes(id));
}

function positionValue(match: Match, id: number): number {
  const terminal = outcomeValue(match, id);
  if (terminal !== undefined) return terminal;
  const { board, players } = match;
  const player = players[id];
  const progress = projectPoints(player.project) / maxProjectPoints;
  const otherProgress = Math.max(...players.filter(other => other.id !== id).map(other => projectPoints(other.project))) /
    maxProjectPoints;
  const turns = 12 - board.round;
  const minimumTurns = Math.max(Math.ceil((26 - player.project.food) / 4), Math.ceil((16 - player.project.materials) / 2));
  const feasibility = minimumTurns <= turns ? 1 / Math.max(1, minimumTurns) : 0;
  const dueDamage = board.tasks.filter(task => task.deadline === board.round + 1)
    .reduce((sum, task) => sum + task.failureDamage, 0);
  const hunger = clamp(consumption(board, board.round + 1) - player.food, 0, 4);
  return 0.05 + 0.45 * progress + 0.12 * clamp(0.5 + progress - otherProgress, 0, 1) +
    0.12 * feasibility + 0.1 * (1 - hunger / 4) +
    0.16 * clamp((board.stability - dueDamage) / 45, 0, 1);
}

interface Projection {
  round: Round;
  opponentsLabor: Labor[];
  pledges: Map<number, Promise[]>;
  rates: Tendencies;
}

function prepareProjection(view: DecisionView, scenario: Scenario): Projection {
  const players = modelPlayers(view);
  const rates = modeledRates(view, scenario);
  const pledges = new Map(players.map(player => [player.id, promisesFor(view, player.id)]));
  const round: Round = {
    board: view.board, players, phase: 'labor', history: [], promises: view.promises,
  };
  return {
    round, pledges, rates,
    opponentsLabor: players.map(player => player.id === view.self.id ? noLabor
      : modelLabor(view.board, player, pledges.get(player.id)!, rates.get(player.id)!.labor)),
  };
}

function settleProjection(view: DecisionView, projection: Projection, plan: Plan): Match {
  const id = view.self.id;
  const labor = [...projection.opponentsLabor];
  labor[id] = plan.labor;
  const stage = settleLabor(projection.round, labor, tie);
  // Spending decisions use the player's actual harvest rather than the modeled allocation.
  if (view.phase === 'spending') stage.players[id] = view.self;
  const actions = stage.players.map(player => player.id === id ? feasibleProjectedSpending(stage.board, player, plan.spending) :
    modelSpending(stage.board, player, projection.pledges.get(player.id)!, projection.rates.get(player.id)!.materials));
  return settleSpending(stage, actions, tie);
}

function feasibleProjectedSpending(board: Board, player: Player, intended: Spending): Spending {
  const publicMaterials: Record<number, number> = {};
  let available = player.materials;
  for (const task of orderedTasks(board)) {
    const qty = Math.min(task.materialsRequired - task.materials, intended.publicMaterials[task.id] ?? 0, available);
    if (qty) publicMaterials[task.id] = qty;
    available -= qty;
  }
  return {
    publicMaterials,
    project: { food: Math.min(player.food, intended.project.food), materials: Math.min(available, intended.project.materials) },
  };
}

function nextProjection(match: Match, id: number, prior: Projection, policy?: Policy): number {
  const round = openRound(match, { event: match.board.nextEvent, regrowth: 0.25 }, policy);
  const rivalLabor = round.players.map(player => player.id === id ? noLabor :
    modelLabor(round.board, player, prior.pledges.get(player.id)!, prior.rates.get(player.id)!.labor));
  const targets = orderedTasks(round.board).filter(task => task.deadline === round.board.round ||
    task.kind === 'restore' && round.board.stability <= 25);
  const choices = [[], ...targets.map(task => [{ player: id, task: task.id, labor: true,
    materials: task.materialsRequired - task.materials }])];
  return Math.max(...choices.map(pledges => {
    const labor = [...rivalLabor];
    labor[id] = modelLabor(round.board, round.players[id], pledges, 1);
    const stage = settleLabor(round, labor, tie);
    const actions = stage.players.map(player => player.id === id ? modelSpending(stage.board, player, pledges, 1) :
      modelSpending(stage.board, player, prior.pledges.get(player.id)!, prior.rates.get(player.id)!.materials));
    return positionValue(settleSpending(stage, actions, tie), id);
  }));
}

interface Selection {
  plan: Plan;
  value: number;
}

function choose(view: DecisionView, profile: Profile, strategy: Strategy): Selection {
  const baseline = strategy === 'baseline';
  const explore = strategy === 'lookahead' || strategy === 'adaptive';
  const ranked = rankCandidates(view, profile, baseline, explore ? 12 : 1);
  if (!explore) return { plan: ranked[0].plan, value: ranked[0].score };

  const model = strategy === 'adaptive' ? scenarios : [{ weight: 1, mode: 'fulfilled' } as const];
  const projections = model.map(scenario => ({ scenario, data: prepareProjection(view, scenario) }));
  const choices = [...ranked.map(entry => entry.plan), { ...emptyPlan, labor: view.phase === 'spending' ? view.ownLabor : noLabor }];
  const competitors = choices.map((plan, index) => {
    let value = 0;
    const immediate: string[] = [];
    for (const { scenario, data } of projections) {
      const first = settleProjection(view, data, plan);
      const result = outcomeValue(first, view.self.id);
      immediate.push(result === 1 ? 'win' : first.outcome?.kind === 'collapse' ? 'collapse'
        : result === 0 ? 'lose' : 'continue');
      value += scenario.weight * (result ?? nextProjection(first, view.self.id, data, view.nextPolicy));
    }
    return { plan, value, immediate: immediate.join('|'), entry: ranked[index], index };
  });
  competitors.sort((a, b) => b.value - a.value || a.index - b.index);
  const best = competitors[0];
  const [survival, project, reciprocity] = profileWeights[profile];
  function preference(candidate: typeof best) {
    const terms = candidate.entry?.terms;
    return terms ? survival * terms[0] + project * terms[1] + reciprocity * terms[2] : 0;
  }
  const chosen = competitors.filter(candidate => best.value - candidate.value <= 0.005 && best.immediate === candidate.immediate)
    .sort((a, b) => preference(b) - preference(a) || b.value - a.value || a.index - b.index)[0];
  return { plan: chosen.plan, value: chosen.value };
}

export function choosePlan(view: DecisionView, profile: Profile, strategy: Strategy = defaultStrategy): Plan {
  return choose(view, profile, strategy).plan;
}

export function planPromises(view: DecisionView, plan: Plan): Promise[] {
  return view.board.tasks.flatMap(task => {
    const labor = plan.labor.tasks.includes(task.id);
    const materials = plan.spending.publicMaterials[task.id] ?? 0;
    return labor || materials > 0 ? [{ player: view.self.id, task: task.id, labor, materials }] : [];
  });
}

export function choosePolicy(view: DecisionView, profile: Profile, strategy: Strategy,
  candidates: readonly Policy[], stage: 'propose' | 'vote'): Policy | undefined {
  const eligible = policies.filter(policy => candidates.includes(policy) && policy !== view.board.policy);
  if (!eligible.length || view.board.round === matchDefaults.maxRounds || stage === 'propose' && view.self.ap < 3) return undefined;
  const projected: Match = { board: view.board, players: modelPlayers(view), history: [...view.history] };
  const next = decisionView(openRound(projected, { event: view.board.nextEvent, regrowth: 0.25 }), view.self.id);
  const base = choose(next, profile, strategy).value;
  const cost = stage === 'propose' ? Math.max(0, choose(view, profile, strategy).value -
    choose({ ...view, self: { ...view.self, ap: view.self.ap - 1 } }, profile, strategy).value) : 0;
  let best: Policy | undefined;
  let improvement = 0;
  for (const policy of eligible) {
    const delta = choose({ ...next, board: { ...next.board, policy } }, profile, strategy).value - base - cost;
    if (delta > improvement) {
      best = policy;
      improvement = delta;
    }
  }
  return best;
}

export function explainPlan(plan: Plan): string {
  const { labor, spending } = plan;
  const contributions = Object.values(spending.publicMaterials).reduce((sum, qty) => sum + qty, 0);
  return `식량 채취 AP ${labor.foodAp}, 물자 채취 AP ${labor.materialAp}, 공공 노동 ${labor.tasks.length}건, 물자 기여 ${contributions}개를 계획합니다.`;
}

/** Meeting language receives structured public promises, never private actions or inventory. */
export async function meetingLine(promises: readonly Promise[],
  generate?: (pledges: readonly Promise[]) => PromiseLike<string>): globalThis.Promise<string> {
  const pledges = promises.map(promise => ({ ...promise }));
  const fallback = promises.length ? promises.map(promise =>
    `과제 ${promise.task}${promise.labor ? '에 노동 참여' : ''}, 물자 ${promise.materials}개를 약속합니다.`).join(' ')
    : '이번 회의에서는 과제 참여를 약속하지 않습니다.';
  try {
    return (await generate?.(pledges))?.trim() || fallback;
  } catch {
    return fallback;
  }
}
