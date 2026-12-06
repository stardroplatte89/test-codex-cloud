import { compareStrategies, comparisonStrategies } from '../dist/index.js';

const [first = '1', last = first, ...requested] = process.argv.slice(2);
if (requested.some(strategy => !comparisonStrategies.includes(strategy))) {
  throw new Error(`Choose a strategy from ${comparisonStrategies.join(', ')}.`);
}
const strategies = requested.length ? requested : comparisonStrategies;
const counts = [5, 6, 8, 10];
const firstIndex = Number(first);
const lastIndex = Number(last);
const fullValidation = firstIndex === 1001 && lastIndex === 2000;
const results = counts.map(count => ({ count, strategies: compareStrategies(firstIndex, lastIndex, strategies, [count]) }));
const aggregate = strategies.map(strategy => {
  const groups = results.map(group => group.strategies.find(row => row.strategy === strategy));
  const sum = key => groups.reduce((total, row) => total + row[key], 0);
  const pairs = sum('pairs');
  const winDelta = (sum('challengerWins') - sum('baselineWins')) / pairs;
  const collapseDelta = (sum('challengerCollapses') - sum('baselineCollapses')) / pairs;
  const meetsThreshold = winDelta >= 0.05 && collapseDelta <= 0.05;
  return { strategy, pairs, winDelta, collapseDelta, meetsThreshold, promotionEligible: fullValidation && meetsThreshold };
});
console.log(JSON.stringify({ first: firstIndex, last: lastIndex, fullValidation, aggregate, results }, null, 2));
