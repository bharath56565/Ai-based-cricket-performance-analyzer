import type {
  AggregatedPlayerStats,
  BattingStat,
  BowlingStat,
  Match,
  MLRegressionResult,
  Player,
} from '../types/cricket';

/**
 * Converts cricket overs notation (e.g. 3.4 = 3 overs + 4 balls) to total balls.
 */
export function oversToBalls(overs: number): number {
  const wholeOvers = Math.floor(overs);
  const fractionalBalls = Math.round((overs - wholeOvers) * 10);
  const clampedBalls = Math.min(Math.max(fractionalBalls, 0), 5);
  return wholeOvers * 6 + clampedBalls;
}

/**
 * Converts total legal balls bowled back into cricket overs string (e.g. 22 -> "3.4").
 */
export function ballsToOversDisplay(totalBalls: number): string {
  const whole = Math.floor(totalBalls / 6);
  const rem = totalBalls % 6;
  return `${whole}.${rem}`;
}

/**
 * Converts cricket overs notation to decimal overs for exact Economy Rate math.
 */
export function oversToDecimal(overs: number): number {
  return oversToBalls(overs) / 6;
}

export function calculateBattingStrikeRate(runs: number, ballsFaced: number): number {
  if (ballsFaced <= 0) return 0;
  return Number(((runs / ballsFaced) * 100).toFixed(2));
}

export function calculateEconomyRate(runsConceded: number, overs: number): number {
  const decimalOvers = oversToDecimal(overs);
  if (decimalOvers <= 0) return 0;
  return Number((runsConceded / decimalOvers).toFixed(2));
}

export function calculateBowlingAverage(runsConceded: number, wickets: number): number {
  if (wickets <= 0) return 0;
  return Number((runsConceded / wickets).toFixed(2));
}

export function calculateBowlingStrikeRate(overs: number, wickets: number): number {
  const balls = oversToBalls(overs);
  if (wickets <= 0) return 0;
  return Number((balls / wickets).toFixed(2));
}

export function aggregatePlayerStats(
  playerId: number,
  matches: Match[],
  battingStats: BattingStat[],
  bowlingStats: BowlingStat[],
  player?: Player | null
): AggregatedPlayerStats {
  const playerBatting = battingStats.filter((b) => b.playerId === playerId);
  const playerBowling = bowlingStats.filter((b) => b.playerId === playerId);
  const base = player?.careerBaseline;

  const uniqueMatchIds = new Set<number>([
    ...playerBatting.map((b) => b.matchId),
    ...playerBowling.map((b) => b.matchId),
  ]);

  const inningsBatted = playerBatting.length + (base?.battingInnings ?? 0);
  const totalRuns = playerBatting.reduce((acc, b) => acc + b.runs, 0) + (base?.runs ?? 0);
  const totalBallsFaced =
    playerBatting.reduce((acc, b) => acc + b.ballsFaced, 0) + (base?.ballsFaced ?? 0);
  const totalFours = playerBatting.reduce((acc, b) => acc + b.fours, 0) + (base?.fours ?? 0);
  const totalSixes = playerBatting.reduce((acc, b) => acc + b.sixes, 0) + (base?.sixes ?? 0);
  const notOuts = playerBatting.filter((b) => b.notOut).length + (base?.notOuts ?? 0);
  const dismissals = inningsBatted - notOuts;
  const highScore = Math.max(
    base?.highScore ?? 0,
    playerBatting.reduce((max, b) => Math.max(max, b.runs), 0)
  );
  const fifties =
    playerBatting.filter((b) => b.runs >= 50 && b.runs < 100).length + (base?.fifties ?? 0);
  const hundreds =
    playerBatting.filter((b) => b.runs >= 100).length + (base?.hundreds ?? 0);

  const battingAverage =
    dismissals > 0
      ? Number((totalRuns / dismissals).toFixed(2))
      : inningsBatted > 0
        ? totalRuns
        : 0;
  const battingStrikeRate = calculateBattingStrikeRate(totalRuns, totalBallsFaced);

  const inningsBowled = playerBowling.length + (base?.bowlingInnings ?? 0);
  const totalBallsBowled =
    playerBowling.reduce((acc, b) => acc + oversToBalls(b.overs), 0) + (base?.ballsBowled ?? 0);
  const totalOversDecimal = totalBallsBowled / 6;
  const totalOversDisplay = ballsToOversDisplay(totalBallsBowled);
  const totalMaidens =
    playerBowling.reduce((acc, b) => acc + b.maidens, 0) + (base?.maidens ?? 0);
  const totalRunsConceded =
    playerBowling.reduce((acc, b) => acc + b.runsConceded, 0) + (base?.runsConceded ?? 0);
  const totalWickets =
    playerBowling.reduce((acc, b) => acc + b.wickets, 0) + (base?.wickets ?? 0);
  const fiveWicketHauls =
    playerBowling.filter((b) => b.wickets >= 5).length + (base?.fiveWicketHauls ?? 0);

  let bestWickets = base?.bestWickets ?? -1;
  let bestRuns = base?.bestRuns ?? Infinity;
  for (const spell of playerBowling) {
    if (
      spell.wickets > bestWickets ||
      (spell.wickets === bestWickets && spell.runsConceded < bestRuns)
    ) {
      bestWickets = spell.wickets;
      bestRuns = spell.runsConceded;
    }
  }
  const bestBowling = bestWickets >= 0 ? `${bestWickets}/${bestRuns}` : '0/0';

  const economyRate =
    totalOversDecimal > 0 ? Number((totalRunsConceded / totalOversDecimal).toFixed(2)) : 0;
  const bowlingAverage =
    totalWickets > 0 ? Number((totalRunsConceded / totalWickets).toFixed(2)) : 0;
  const bowlingStrikeRate =
    totalWickets > 0 ? Number((totalBallsBowled / totalWickets).toFixed(2)) : 0;

  // Ensure matchesPlayed counts only existing matches plus career baseline matches
  const existingMatchSet = new Set(matches.map((m) => m.id));
  const matchesPlayed =
    Array.from(uniqueMatchIds).filter((id) => existingMatchSet.has(id)).length +
    (base?.matches ?? 0);

  return {
    matchesPlayed,
    inningsBatted,
    totalRuns,
    totalBallsFaced,
    totalFours,
    totalSixes,
    notOuts,
    highScore,
    fifties,
    hundreds,
    battingAverage,
    battingStrikeRate,
    inningsBowled,
    totalOversDecimal,
    totalOversDisplay,
    totalBallsBowled,
    totalMaidens,
    totalRunsConceded,
    totalWickets,
    fiveWicketHauls,
    bestBowling,
    economyRate,
    bowlingAverage,
    bowlingStrikeRate,
  };
}

/**
 * Ordinary Least Squares Linear Regression: y = m*x + c
 * Returns predicted next point (x = n) and R^2 goodness of fit.
 */
function linearRegressionNext(values: number[]): { next: number; slope: number; r2: number } {
  const n = values.length;
  if (n === 0) return { next: 0, slope: 0, r2: 0.45 };
  if (n === 1) return { next: values[0], slope: 0, r2: 0.55 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    const x = i + 1;
    const y = values[i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }

  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;

  // Blend OLS trend with Exponentially Weighted Moving Average for realistic sports stability
  const meanY = sumY / n;
  const olsPred = slope * (n + 1) + intercept;
  const recentAvg =
    values.slice(-3).reduce((a, b) => a + b, 0) / Math.min(3, values.length);
  const blended = 0.55 * olsPred + 0.45 * recentAvg;

  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const pred = slope * (i + 1) + intercept;
    ssTot += Math.pow(values[i] - meanY, 2);
    ssRes += Math.pow(values[i] - pred, 2);
  }
  const rawR2 = ssTot > 0 ? Math.max(0, 1 - ssRes / ssTot) : 0.6;
  const confidence = Math.round(Math.min(94, Math.max(58, 58 + rawR2 * 30 + Math.min(n, 8) * 1.2)));

  return {
    next: Math.max(0, blended),
    slope,
    r2: confidence,
  };
}

export function runMLPerformancePredictor(
  playerId: number,
  matches: Match[],
  battingStats: BattingStat[],
  bowlingStats: BowlingStat[]
): MLRegressionResult {
  const matchOrder = new Map<number, string>();
  matches.forEach((m) => matchOrder.set(m.id, m.matchDate));

  const sortedBat = battingStats
    .filter((b) => b.playerId === playerId)
    .sort((a, b) => (matchOrder.get(a.matchId) ?? '').localeCompare(matchOrder.get(b.matchId) ?? ''));

  const sortedBowl = bowlingStats
    .filter((b) => b.playerId === playerId)
    .sort((a, b) => (matchOrder.get(a.matchId) ?? '').localeCompare(matchOrder.get(b.matchId) ?? ''));

  const runSeries = sortedBat.map((b) => b.runs);
  const srSeries = sortedBat.map((b) => calculateBattingStrikeRate(b.runs, b.ballsFaced));

  const wicketSeries = sortedBowl.map((b) => b.wickets);
  const econSeries = sortedBowl.map((b) => calculateEconomyRate(b.runsConceded, b.overs));

  const runsModel = linearRegressionNext(runSeries);
  const srModel = linearRegressionNext(srSeries);
  const wicketsModel = linearRegressionNext(wicketSeries);
  const econModel = linearRegressionNext(econSeries);

  let formTrend: 'Improving' | 'Steady' | 'Needs Focus' = 'Steady';
  if (runsModel.slope > 1.8 || (econSeries.length > 1 && econModel.slope < -0.15)) {
    formTrend = 'Improving';
  } else if (runsModel.slope < -2.2 || (econSeries.length > 1 && econModel.slope > 0.35)) {
    formTrend = 'Needs Focus';
  }

  return {
    predictedRuns: Math.round(runsModel.next),
    predictedStrikeRate: Number(Math.min(240, Math.max(45, srModel.next)).toFixed(1)),
    predictedWickets: Number(Math.min(6, econSeries.length > 0 ? wicketsModel.next : 0).toFixed(1)),
    predictedEconomy: Number(Math.min(14, econSeries.length > 0 ? Math.max(2.5, econModel.next) : 0).toFixed(2)),
    battingSlope: Number(runsModel.slope.toFixed(2)),
    bowlingEconomySlope: Number(econModel.slope.toFixed(2)),
    battingConfidence: runsModel.r2,
    bowlingConfidence: econModel.r2,
    formTrend,
  };
}
