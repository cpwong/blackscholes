// Black–Scholes (1973) formulas for European options on a stock without dividends.
export const DAYS_PER_YEAR = 365;
export const MAX_IMPLIED_VOLATILITY = 4;
export const IV_PREMIUM_TOLERANCE = 1e-8;

function normalDensity(x) {
  return Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
}

function normalCDF(x) {
  if (x === 0) return 0.5;
  if (x < 0) return 1 - normalCDF(-x);

  const k = 1 / (1 + 0.2316419 * x);
  return 1 - normalDensity(x) * k *
    (0.31938153 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));
}

function validContract({ stock, strike, time, rate }) {
  return [stock, strike, time, rate].every(Number.isFinite) && stock > 0 && strike > 0 && time >= 0;
}

// Time is in years. The annual interest rate and volatility are fractions.
// Theta is per day and vega is per percentage point. Undefined Greeks are null.
export function priceOptions({ stock, strike, time, rate, vol }) {
  if (!validContract({ stock, strike, time, rate }) || !Number.isFinite(vol) || vol < 0) {
    throw new RangeError('Pricing requires positive stock and strike prices, nonnegative time and volatility, and a finite interest rate.');
  }

  const callIntrinsic = Math.max(0, stock - strike);
  const putIntrinsic = Math.max(0, strike - stock);

  if (time === 0) {
    const atStrike = stock === strike;
    return {
      call: { premium: callIntrinsic, intrinsic: callIntrinsic, extrinsic: 0, delta: atStrike ? null : Number(stock > strike), theta: null },
      put: { premium: putIntrinsic, intrinsic: putIntrinsic, extrinsic: 0, delta: atStrike ? null : (stock < strike ? -1 : 0), theta: null },
      gamma: atStrike ? null : 0,
      vega: 0,
    };
  }

  const rootTime = Math.sqrt(time);
  const totalVolatility = vol * rootTime;
  const discountedStrike = strike * Math.exp(-rate * time);
  const logForwardMoneyness = Math.log(stock / strike) + rate * time;
  // At zero volatility the payoff is determined by the discounted strike.
  const d1 = totalVolatility === 0
    ? (stock === discountedStrike ? 0 : Math.sign(stock - discountedStrike) * Infinity)
    : logForwardMoneyness / totalVolatility + totalVolatility / 2;
  const d2 = d1 - totalVolatility;
  const callProbability = normalCDF(d1);
  const exerciseProbability = normalCDF(d2);
  const density = normalDensity(d1);

  const callPremium = Math.max(0, stock * callProbability - discountedStrike * exerciseProbability);
  const putPremium = Math.max(0, discountedStrike * (1 - exerciseProbability) - stock * (1 - callProbability));
  const timeDecay = -stock * density * vol / (2 * rootTime);
  const strikeDecay = rate * discountedStrike;

  return {
    call: {
      premium: callPremium,
      intrinsic: callIntrinsic,
      extrinsic: callPremium - callIntrinsic,
      delta: callProbability,
      theta: (timeDecay - strikeDecay * exerciseProbability) / DAYS_PER_YEAR,
    },
    put: {
      premium: putPremium,
      intrinsic: putIntrinsic,
      extrinsic: putPremium - putIntrinsic,
      delta: callProbability - 1,
      theta: (timeDecay + strikeDecay * (1 - exerciseProbability)) / DAYS_PER_YEAR,
    },
    gamma: totalVolatility > 0 ? density / (stock * totalVolatility) : (d1 === 0 ? null : 0),
    vega: stock * rootTime * density / 100,
  };
}

export function impliedVolatilityPremiumRange(contract, optionType) {
  if (!validContract(contract) || contract.time === 0 ||
      (optionType !== 'call' && optionType !== 'put')) {
    return null;
  }

  const minPremium = priceOptions({ ...contract, vol: 0 })[optionType].premium;
  const maxPremium = priceOptions({ ...contract, vol: MAX_IMPLIED_VOLATILITY })[optionType].premium;
  return Number.isFinite(minPremium) && Number.isFinite(maxPremium) ? { minPremium, maxPremium } : null;
}

// Find annualized volatility as a fraction within the supported range.
export function solveImpliedVolatility(contract, optionType, premium) {
  const range = impliedVolatilityPremiumRange(contract, optionType);
  if (!range || !Number.isFinite(premium) || premium < 0) {
    return { status: 'invalid-input' };
  }

  const { minPremium, maxPremium } = range;
  let low = 0;
  let high = MAX_IMPLIED_VOLATILITY;

  if (premium < minPremium - IV_PREMIUM_TOLERANCE || premium > maxPremium + IV_PREMIUM_TOLERANCE) {
    return { status: 'out-of-range', ...range };
  }
  if (maxPremium - minPremium <= IV_PREMIUM_TOLERANCE) {
    return { status: 'indeterminate', ...range };
  }
  if (Math.abs(premium - minPremium) <= IV_PREMIUM_TOLERANCE) return { status: 'solved', volatility: low };
  if (Math.abs(premium - maxPremium) <= IV_PREMIUM_TOLERANCE) return { status: 'solved', volatility: high };

  for (let step = 0; step < 64; step++) {
    const mid = (low + high) / 2;
    const estimate = priceOptions({ ...contract, vol: mid })[optionType].premium;
    if (Math.abs(estimate - premium) <= IV_PREMIUM_TOLERANCE) return { status: 'solved', volatility: mid };
    if (estimate < premium) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return { status: 'no-convergence', ...range };
}
