import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAYS_PER_YEAR, MAX_IMPLIED_VOLATILITY, priceOptions, solveImpliedVolatility } from '../blackscholes.js';

const benchmark = Object.freeze({ stock: 100, strike: 100, time: 1, rate: 0.05, vol: 0.2 });

function closeTo(actual, expected, tolerance) {
  assert.ok(Math.abs(actual - expected) < tolerance, 'Expected ' + actual + ' to be close to ' + expected);
}

test('prices a one-year at-the-money contract and reports Greeks in the documented units', () => {
  const result = priceOptions(benchmark);
  closeTo(result.call.premium, 10.45058, 0.0001);
  closeTo(result.put.premium, 5.57353, 0.0001);
  closeTo(result.call.delta, 0.63683, 0.00001);
  closeTo(result.put.delta, -0.36317, 0.00001);
  closeTo(result.call.theta, -0.01757, 0.00001);
  closeTo(result.gamma, 0.01876, 0.00001);
  closeTo(result.vega, 0.37524, 0.00001);
});

test('satisfies put-call parity and returns the same result across independent scenarios', () => {
  const first = priceOptions(benchmark);
  assert.notEqual(priceOptions({ ...benchmark, stock: 150 }).call.premium, first.call.premium);
  const second = priceOptions(benchmark);
  assert.deepEqual(second, first);
  assert.notEqual(first.call, second.call);
  closeTo(first.call.premium - first.put.premium, 100 - 100 * Math.exp(-0.05), 1e-10);
});

test('preserves the example workshop premiums and displays the correct put extrinsic value', () => {
  const scenario = { ...benchmark, time: 90 / DAYS_PER_YEAR, rate: 0.0445 };
  const initial = priceOptions(scenario);
  assert.equal(initial.call.premium.toFixed(2), '4.51');
  assert.equal(initial.put.premium.toFixed(2), '3.42');

  const higherStock = priceOptions({ ...scenario, stock: 110 });
  assert.equal(higherStock.call.premium.toFixed(2), '11.84');
  assert.equal(higherStock.put.extrinsic.toFixed(2), '0.75');
});

test('prices contracts at expiration and identifies undefined Greeks', () => {
  const inTheMoney = priceOptions({ ...benchmark, stock: 90, time: 0 });
  assert.deepEqual(inTheMoney.call, { premium: 0, intrinsic: 0, extrinsic: 0, delta: 0, theta: null });
  assert.deepEqual(inTheMoney.put, { premium: 10, intrinsic: 10, extrinsic: 0, delta: -1, theta: null });
  assert.equal(inTheMoney.gamma, 0);
  assert.equal(inTheMoney.vega, 0);

  const atTheMoney = priceOptions({ ...benchmark, time: 0 });
  assert.equal(atTheMoney.call.delta, null);
  assert.equal(atTheMoney.put.delta, null);
  assert.equal(atTheMoney.gamma, null);
});

test('prices the deterministic payoff at zero volatility', () => {
  const deterministic = priceOptions({ ...benchmark, vol: 0 });
  closeTo(deterministic.call.premium, 100 - 100 * Math.exp(-0.05), 1e-10);
  assert.equal(deterministic.put.premium, 0);
  assert.equal(deterministic.gamma, 0);

  const atStrike = priceOptions({ ...benchmark, rate: 0, vol: 0 });
  assert.equal(atStrike.call.premium, 0);
  assert.equal(atStrike.put.premium, 0);
  assert.equal(atStrike.gamma, null);
});

test('recovers implied volatility for calls and puts without changing the input scenario', () => {
  const prices = priceOptions(benchmark);
  for (const type of ['call', 'put']) {
    const solution = solveImpliedVolatility(benchmark, type, prices[type].premium);
    assert.equal(solution.status, 'solved');
    closeTo(solution.volatility, benchmark.vol, 1e-8);
  }
  assert.deepEqual(priceOptions(benchmark), prices);
});

test('reports an attainable premium range and accepts both volatility endpoints', () => {
  const min = priceOptions({ ...benchmark, vol: 0 }).call.premium;
  const max = priceOptions({ ...benchmark, vol: MAX_IMPLIED_VOLATILITY }).call.premium;
  for (const premium of [min - 1, max + 1]) {
    assert.deepEqual(solveImpliedVolatility(benchmark, 'call', premium), {
      status: 'out-of-range', minPremium: min, maxPremium: max,
    });
  }
  assert.deepEqual(solveImpliedVolatility(benchmark, 'call', min), { status: 'solved', volatility: 0 });
  assert.deepEqual(solveImpliedVolatility(benchmark, 'call', max), {
    status: 'solved', volatility: MAX_IMPLIED_VOLATILITY,
  });
});

test('distinguishes invalid contracts from premiums that are insensitive to volatility', () => {
  assert.throws(() => priceOptions({ ...benchmark, time: -1 }), RangeError);
  assert.throws(() => priceOptions({ ...benchmark, vol: NaN }), RangeError);
  assert.equal(solveImpliedVolatility({ ...benchmark, time: 0 }, 'call', 0).status, 'invalid-input');
  assert.equal(solveImpliedVolatility(benchmark, 'unknown', 5).status, 'invalid-input');
  assert.equal(solveImpliedVolatility(benchmark, 'put', -1).status, 'invalid-input');
  assert.equal(
    solveImpliedVolatility({ ...benchmark, stock: 1000, time: 1 / DAYS_PER_YEAR }, 'put', 0).status,
    'indeterminate',
  );
});
