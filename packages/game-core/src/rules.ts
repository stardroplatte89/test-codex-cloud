import { createHash } from 'node:crypto';

export const matchDefaults = {
  humanPlayers: 1, aiPlayers: 5, minPlayers: 5, maxPlayers: 10, maxRounds: 12,
} as const;

export const policies = ['limit-materials', 'pause-project'] as const;
export type Policy = typeof policies[number];
export type EventKind = 'cold' | 'storm' | 'contamination';
export type TaskKind = 'repair' | 'restore' | 'infrastructure';

export interface Resources { food: number; materials: number }
export interface Player extends Resources {
  id: number;
  project: Resources;
  ap: number;
  shortage: number;
}
export interface Task {
  id: number;
  kind: TaskKind;
  labor: number;
  materials: number;
  laborRequired: number;
  materialsRequired: number;
  deadline?: number;
  failureDamage: number;
  laborCost: number;
  minimumWorkers: number;
}
export interface Labor {
  foodAp: number;
  materialAp: number;
  tasks: readonly number[];
}
export interface Spending {
  project: Resources;
  publicMaterials: Readonly<Record<number, number>>;
}
export interface Promise {
  player: number;
  task: number;
  labor: boolean;
  materials: number;
}
export interface Observation {
  round: number;
  player: number;
  task: number;
  labor?: number;
  materials?: number;
  laborSpent: number;
  materialSpent: number;
  laborOpportunity: number;
  materialOpportunity: number;
}
export interface RoundReport {
  completed: number[];
  failed: number[];
  observations: Observation[];
}
export interface Outcome {
  kind: 'collapse' | 'complete' | 'ranked';
  leaders: number[];
  standings?: { player: number; rank: number }[];
}
export interface Board {
  round: number;
  stock: Resources;
  stability: number;
  infrastructure: number;
  tasks: Task[];
  nextTaskId: number;
  policy?: Policy;
  state?: { kind: EventKind; until: number };
  nextEvent?: EventKind;
}
export interface Match {
  board: Board;
  players: Player[];
  history: Observation[];
  report?: RoundReport;
  outcome?: Outcome;
}
export interface Round {
  board: Board;
  players: Player[];
  history: readonly Observation[];
  phase: 'labor' | 'spending';
  promises: readonly Promise[];
  labor?: readonly Labor[];
  beforeLabor?: Board;
  beforeHarvest?: readonly Player[];
  nextPolicy?: Policy;
}
export interface Forecast {
  event?: EventKind;
  nextEvent?: EventKind;
  regrowth: number;
}
export type TieOrder = (domain: string, id: number) => number;

export const noLabor: Labor = { foodAp: 0, materialAp: 0, tasks: [] };
export const noSpending: Spending = { project: { food: 0, materials: 0 }, publicMaterials: {} };
export const projectGoal = { food: 26, materials: 16 } as const;
export const projectCap = { food: 4, materials: 2 } as const;
export const materialCap = 12;
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
export const integer = (x: number) => Number.isSafeInteger(x) && x >= 0;

const eventCards: readonly EventKind[] = ['cold', 'cold', 'storm', 'storm', 'contamination', 'contamination'];
const eventEffects = {
  cold: { immediate: 6, failure: 15 },
  storm: { immediate: 9, failure: 17 },
  contamination: { immediate: 3, failure: 14 },
} as const;

function hash(seed: string, ...tokens: (number | string)[]) {
  return createHash('sha256').update([seed, ...tokens].join('|')).digest();
}

export function createSchedule(seed: string) {
  if (!/^(0|[1-9]\d*)$/.test(seed) || BigInt(seed) > 0xffffffffffffffffn) {
    throw new RangeError('Expected an unsigned 64-bit decimal seed.');
  }
  const deck = eventCards.map((kind, index) => ({ kind, key: hash(seed, 'event', index + 1), index }))
    .sort((a, b) => a.key.compare(b.key) || a.index - b.index);
  return {
    profileOffset: hash(seed, 'ai_profile').readUInt32BE() % 4,
    forecast(round: number): Forecast {
      return {
        event: round % 2 ? deck[(round - 1) / 2]?.kind : undefined,
        nextEvent: round % 2 === 0 ? deck[round / 2]?.kind : undefined,
        regrowth: 0.15 + 0.20 * hash(seed, 'food_regrowth', round).readUInt32BE() / 2 ** 32,
      };
    },
    tie(round: number): TieOrder {
      const ranks = new Map<string, Map<number, number>>();
      return (domain, id) => {
        if (!ranks.has(domain)) {
          const [label, token] = domain.split(':');
          const sorted = Array.from({ length: 10 }, (_, i) => ({
            id: i, key: hash(seed, label, round, token, i),
          })).sort((a, b) => a.key.compare(b.key) || a.id - b.id);
          ranks.set(domain, new Map(sorted.map((entry, rank) => [entry.id, rank])));
        }
        return ranks.get(domain)!.get(id)!;
      };
    },
  };
}

export function createMatch(count: number): Match {
  if (!Number.isInteger(count) || count < 5 || count > 10) throw new RangeError('Expected 5–10 players.');
  return {
    board: {
      round: 0, stock: { food: 10 * count, materials: 18 * count }, stability: 90,
      infrastructure: 0, tasks: [], nextTaskId: 1,
    },
    players: Array.from({ length: count }, (_, id) => ({
      id, food: 3, materials: 0, project: { food: 0, materials: 0 }, ap: 6, shortage: 0,
    })),
    history: [],
  };
}

export function projectPoints(project: Resources): number {
  const food = project.food * projectGoal.materials;
  const materials = project.materials * projectGoal.food;
  return 14 * Math.min(food, materials) + 3 * (food + materials);
}

export const maxProjectPoints = projectPoints(projectGoal);

export function consumption(board: Board, round = board.round): number {
  return board.state?.kind === 'cold' && board.state.until >= round ||
    round === board.round + 1 && board.nextEvent === 'cold' ? 3 : 2;
}

export function harvestFood(board: Board, count: number, regrowth: number): number {
  const modifier = board.state && board.state.kind !== 'cold' ? -0.10 : 0;
  const rate = clamp(regrowth + 0.10 * board.infrastructure + modifier, 0, 0.60);
  return Math.min(20 * count, board.stock.food + Math.ceil(11 * count / 4) + Math.floor(rate * board.stock.food));
}

export function openRound(match: Match, forecast: Forecast, policy?: Policy): Round {
  if (match.outcome || match.board.round >= matchDefaults.maxRounds) throw new Error('Match already ended.');
  const count = match.players.length;
  const board: Board = {
    ...match.board, round: match.board.round + 1, stock: { ...match.board.stock },
    tasks: match.board.tasks.map(task => ({ ...task })), nextEvent: forecast.nextEvent, policy,
  };
  const round = board.round;
  if (board.state && board.state.until < round) board.state = undefined;
  function addTask(kind: TaskKind, materialsRequired: number, laborRequired: number, failureDamage = 0) {
    board.tasks.push({
      id: board.nextTaskId++, kind, materials: 0, labor: 0, materialsRequired, laborRequired,
      laborCost: 2, minimumWorkers: Math.ceil(count / 2), failureDamage,
      deadline: kind === 'repair' ? round + 1 : undefined,
    });
  }
  if (forecast.event) {
    const event = eventEffects[forecast.event];
    board.stability -= event.immediate;
    board.state = { kind: forecast.event, until: round + 1 };
    if (forecast.event === 'contamination') board.stock.food = Math.max(0, board.stock.food - 2 * count);
    if (!board.tasks.some(task => task.kind === 'repair')) {
      addTask('repair', forecast.event === 'storm' ? Math.ceil(4 * count / 3) : count, 1, event.failure);
    }
  }
  const remaining = matchDefaults.maxRounds - round + 1;
  const canRestore = board.stability <= 75 && remaining >= 2;
  board.tasks = board.tasks.filter(task => {
    const laborLeft = task.laborRequired - task.labor;
    if (task.kind === 'restore') return laborLeft <= remaining;
    if (task.kind === 'infrastructure') {
      return laborLeft < remaining && !(canRestore && task.labor === 0 && task.materials === 0);
    }
    return true;
  });
  if (!board.tasks.some(task => task.kind !== 'repair')) {
    if (canRestore) addTask('restore', count, 2);
    else if (board.stability > 75 && board.infrastructure < 2 && remaining >= 3) {
      addTask('infrastructure', Math.ceil(3 * count / 2), 2);
    }
  }
  if (round > 1) board.stock.food = harvestFood(board, count, forecast.regrowth);
  const meals = consumption(board);
  const players = match.players.map(player => {
    const shortage = Math.max(0, meals - player.food);
    return { ...player, food: Math.max(0, player.food - meals), ap: 6 - Math.min(4, shortage), shortage };
  });
  return { board, players, history: match.history, phase: 'labor', promises: [] };
}

export function validLabor(board: Board, player: Player, action: Labor): boolean {
  if (!integer(action.foodAp) || !integer(action.materialAp) ||
      action.materialAp > materialCap - player.materials ||
      (board.policy === 'limit-materials' && action.materialAp > 1) ||
      new Set(action.tasks).size !== action.tasks.length) return false;
  let cost = action.foodAp + action.materialAp;
  for (const id of action.tasks) {
    const task = board.tasks.find(current => current.id === id);
    if (!task || task.labor >= task.laborRequired) return false;
    cost += task.laborCost;
  }
  return cost <= player.ap;
}

export function validSpending(board: Board, player: Player, action: Spending): boolean {
  const { food, materials } = action.project;
  if (!integer(food) || !integer(materials) ||
      food > Math.min(player.food, projectCap.food, projectGoal.food - player.project.food) ||
      materials > Math.min(projectCap.materials, projectGoal.materials - player.project.materials) ||
      (board.policy === 'pause-project' && (food !== 0 || materials !== 0))) return false;
  let cost = materials;
  for (const [id, qty] of Object.entries(action.publicMaterials)) {
    if (!integer(qty) || !board.tasks.some(task => String(task.id) === id && task.materials < task.materialsRequired)) {
      return false;
    }
    cost += qty;
  }
  return cost <= player.materials;
}

/** Accepts an edit without discarding the last valid submission. */
export function recordSubmission<T>(previous: T, submission: T, validate: (action: T) => boolean): T {
  return validate(submission) ? submission : previous;
}

function allocate(supply: number, requests: number[], tie: TieOrder, domain: string) {
  const total = requests.reduce((sum, n) => sum + n, 0);
  if (total <= supply) return requests;
  const distributed = requests.map(n => Math.floor(supply * n / total));
  const remainder = supply - distributed.reduce((sum, n) => sum + n, 0);
  if (remainder === 0) return distributed;
  const ranked = requests.map((n, id) => ({ id, remainder: supply * n % total }))
    .sort((a, b) => b.remainder - a.remainder || tie(domain, a.id) - tie(domain, b.id) || a.id - b.id);
  for (let index = 0; index < remainder; index++) distributed[ranked[index].id]++;
  return distributed;
}

export function settleLabor(round: Round, submitted: readonly Labor[], tie: TieOrder): Round {
  if (round.phase !== 'labor') throw new Error('Wrong stage for labor settlement.');
  const { board, players } = round;
  const labor = players.map((player, i) => recordSubmission(noLabor, submitted[i] ?? noLabor,
    action => validLabor(board, player, action)));
  const food = allocate(board.stock.food, labor.map(action => 2 * action.foodAp), tie, 'harvest_tie:food');
  const materials = allocate(board.stock.materials, labor.map(action => action.materialAp), tie, 'harvest_tie:materials');
  return {
    ...round, phase: 'spending', labor, beforeLabor: board, beforeHarvest: players, board: {
      ...board,
      stock: {
        food: board.stock.food - food.reduce((a, b) => a + b, 0),
        materials: board.stock.materials - materials.reduce((a, b) => a + b, 0),
      },
      tasks: board.tasks.map(task => ({
        ...task, labor: task.labor + Number(task.labor < task.laborRequired &&
          labor.filter(action => action.tasks.includes(task.id)).length >= task.minimumWorkers),
      })),
    },
    players: players.map((player, i) => ({ ...player, food: player.food + food[i], materials: player.materials + materials[i] })),
  };
}

export function settleSpending(round: Round, submitted: readonly Spending[], tie: TieOrder): Match {
  if (round.phase !== 'spending') throw new Error('Wrong stage for spending settlement.');
  const board = { ...round.board, tasks: [] as Task[] };
  const actions = round.players.map((player, i) => recordSubmission(noSpending, submitted[i] ?? noSpending,
    action => validSpending(round.board, player, action)));
  const players = round.players.map((player, i) => ({
    ...player,
    food: player.food - actions[i].project.food,
    materials: player.materials - actions[i].project.materials,
    project: {
      food: player.project.food + actions[i].project.food,
      materials: player.project.materials + actions[i].project.materials,
    },
  }));
  const report: RoundReport = { completed: [], failed: [], observations: [] };
  const shortage = players.reduce((sum, player) => sum + player.shortage, 0);
  let stability = board.stability - Math.min(6, Math.ceil(3 * shortage / players.length));
  for (const task of round.board.tasks) {
    const requested = actions.map(action => action.publicMaterials[task.id] ?? 0);
    const remaining = task.materialsRequired - task.materials;
    const accepted = allocate(remaining, requested, tie, `contribution_tie:${task.id}`);
    const updated = { ...task, materials: task.materials + accepted.reduce((a, b) => a + b, 0) };
    for (const [i, player] of players.entries()) {
      player.materials -= accepted[i];
      const promise = round.promises.find(entry => entry.player === player.id && entry.task === task.id);
      const laborOpportunity = (round.beforeLabor ?? round.board).tasks
        .some(before => before.id === task.id && before.labor < before.laborRequired) ? task.laborCost : 0;
      const laborSpent = round.labor?.[i]?.tasks.includes(task.id) ? task.laborCost : 0;
      const promised = promise?.materials ?? 0;
      // A filled task can hide proportional cuts. An ambiguous shortfall is not evidence of under-delivery.
      const materials = promised > 0 && remaining > 0 && (updated.materials < task.materialsRequired || accepted[i] >= promised)
        ? Math.min(1, accepted[i] / promised) : undefined;
      report.observations.push({
        round: board.round, player: player.id, task: task.id,
        labor: promise?.labor && laborOpportunity > 0 ? Number(laborSpent > 0) : undefined,
        materials, laborSpent, materialSpent: accepted[i], laborOpportunity, materialOpportunity: remaining,
      });
    }
    if (updated.materials >= task.materialsRequired && task.labor >= task.laborRequired) {
      report.completed.push(task.id);
      if (task.kind === 'restore') stability += 12;
      if (task.kind === 'infrastructure') board.infrastructure = Math.min(2, board.infrastructure + 1);
      if (task.kind === 'repair') board.state = undefined;
    } else if (task.deadline === board.round) {
      report.failed.push(task.id);
      stability -= task.failureDamage;
    } else {
      board.tasks.push(updated);
    }
  }
  board.stability = clamp(stability, 0, 100);
  const scores = players.map(player => projectPoints(player.project));
  const best = Math.max(...scores);
  const leaders = players.filter((_, i) => scores[i] === best).map(player => player.id);
  let outcome: Outcome | undefined;
  if (board.stability === 0) outcome = { kind: 'collapse', leaders: [] };
  else if (best === maxProjectPoints) outcome = { kind: 'complete', leaders };
  else if (board.round === matchDefaults.maxRounds) {
    const standings = players.map((player, i) => ({
      player: player.id, rank: 1 + scores.filter(score => score > scores[i]).length,
    })).sort((a, b) => a.rank - b.rank || a.player - b.player);
    outcome = { kind: 'ranked', leaders, standings };
  }
  return { board, players, history: [...round.history, ...report.observations], report, outcome };
}

export function resolvePolicy(round: Round, proposals: readonly (Policy | undefined)[], votes: readonly (Policy | undefined)[]) {
  const eligible = round.players.map((player, i) => round.board.round < matchDefaults.maxRounds &&
    player.ap >= 3 && proposals[i] !== round.board.policy ? proposals[i] : undefined);
  const winner = policies.find(policy => eligible.includes(policy) &&
    round.players.reduce((count, _, i) => count + Number(votes[i] === policy), 0) > round.players.length / 2);
  return {
    policy: winner,
    round: winner ? {
      ...round,
      nextPolicy: winner,
      players: round.players.map((player, i) => eligible[i] === winner ? { ...player, ap: player.ap - 1 } : player),
    } : round,
  };
}
