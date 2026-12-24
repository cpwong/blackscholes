// Black–Scholes (1973) formulas for European options on a stock without dividends.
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

export const optionBSM = {
  stock: 100,
  strike: 100,
  time: 90 / 365,
  rate: 0.0025,
  vol: 0.2,

  callPrice: 0,
  callInt: 0,
  callExt: 0,
  callDelta: 0,
  callTheta: 0,
  putPrice: 0,
  putInt: 0,
  putExt: 0,
  putDelta: 0,
  putTheta: 0,
  gamma: 0,
  vega: 0,

  calculate() {
    const { stock, strike, time, rate, vol } = this;
    this.callInt = Math.max(0, stock - strike);
    this.putInt = Math.max(0, strike - stock);

    if (time === 0) {
      this.callPrice = this.callInt;
      this.putPrice = this.putInt;
      this.callExt = this.putExt = 0;
      this.callDelta = stock === strike ? NaN : Number(stock > strike);
      this.putDelta = this.callDelta - 1;
      this.callTheta = this.putTheta = NaN;
      this.gamma = stock === strike ? NaN : 0;
      this.vega = 0;
      return;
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

    this.callPrice = Math.max(0, stock * callProbability - discountedStrike * exerciseProbability);
    this.putPrice = Math.max(0, discountedStrike * (1 - exerciseProbability) - stock * (1 - callProbability));
    this.callExt = this.callPrice - this.callInt;
    this.putExt = this.putPrice - this.putInt;
    this.callDelta = callProbability;
    this.putDelta = callProbability - 1;

    const timeDecay = -stock * density * vol / (2 * rootTime);
    const strikeDecay = rate * discountedStrike;
    this.callTheta = (timeDecay - strikeDecay * exerciseProbability) / 365;
    this.putTheta = (timeDecay + strikeDecay * (1 - exerciseProbability)) / 365;
    this.gamma = totalVolatility > 0 ? density / (stock * totalVolatility) : (d1 === 0 ? NaN : 0);
    this.vega = stock * rootTime * density / 100;
  },
};

// Find the annualized volatility (as a fraction) in the supported range of 0–400%.
export function calculateIV(optionType, premium) {
  const model = { ...optionBSM };
  const target = Number(premium);
  if (!(model.time > 0 && model.stock > 0 && model.strike > 0 && Number.isFinite(target) && target >= 0)) {
    return 'NA';
  }

  const priceKey = optionType === 'call' ? 'callPrice' : 'putPrice';
  function priceAt(volatility) {
    model.vol = volatility;
    model.calculate();
    return model[priceKey];
  }

  let low = 0;
  let high = 4;
  const lowPrice = priceAt(low);
  const highPrice = priceAt(high);
  const epsilon = 1e-8;
  if (target < lowPrice - epsilon || target > highPrice + epsilon || highPrice === lowPrice) return 'NA';
  if (Math.abs(target - lowPrice) <= epsilon) return low;
  if (Math.abs(target - highPrice) <= epsilon) return high;

  for (let step = 0; step < 64; step++) {
    const mid = (low + high) / 2;
    const price = priceAt(mid);
    if (Math.abs(price - target) <= epsilon) return mid;
    if (price < target) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return 'NA';
}
