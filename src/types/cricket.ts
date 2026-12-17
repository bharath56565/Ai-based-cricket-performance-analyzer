export type UserRole = 'admin' | 'player';

export type PlayerRole = 'Batsman' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';

export type MatchFormat = 'T20' | 'ODI' | 'Test';

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  playerId?: number;
  createdAt: string;
}

export interface PlayerCareerBaseline {
  matches?: number;
  battingInnings?: number;
  runs?: number;
  ballsFaced?: number;
  fours?: number;
  sixes?: number;
  notOuts?: number;
  highScore?: number;
  fifties?: number;
  hundreds?: number;
  bowlingInnings?: number;
  ballsBowled?: number;
  maidens?: number;
  runsConceded?: number;
  wickets?: number;
  fiveWicketHauls?: number;
  bestWickets?: number;
  bestRuns?: number;
}

export interface Player {
  id: number;
  name: string;
  jerseyNumber: number | string;
  playerRole: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  team: string;
  avatarUrl: string;
  careerBaseline?: PlayerCareerBaseline;
}

export interface Match {
  id: number;
  matchDate: string;
  opponent: string;
  venue: string;
  format: MatchFormat;
  result: string;
  teamScore: string;
  opponentScore: string;
}

export interface BattingStat {
  id: number;
  matchId: number;
  playerId: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  notOut: boolean;
}

export interface BowlingStat {
  id: number;
  matchId: number;
  playerId: number;
  overs: number; // Cricket notation, e.g., 4.0 or 3.4 (3 overs 4 balls)
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
}

export interface AIPrediction {
  id: number;
  playerId: number;
  createdAt: string;
  predictedRuns: number;
  predictedStrikeRate: number;
  predictedWickets: number;
  predictedEconomy: number;
  battingConfidence: number;
  bowlingConfidence: number;
  formTrend: 'Improving' | 'Steady' | 'Needs Focus';
  strengths: string[];
  weaknesses: string[];
  bowlingSuggestions: string[];
  battingSuggestions: string[];
  tacticalSummary: string;
}

export interface AggregatedPlayerStats {
  matchesPlayed: number;
  inningsBatted: number;
  totalRuns: number;
  totalBallsFaced: number;
  totalFours: number;
  totalSixes: number;
  notOuts: number;
  highScore: number;
  fifties: number;
  hundreds: number;
  battingAverage: number;
  battingStrikeRate: number;
  inningsBowled: number;
  totalOversDecimal: number;
  totalOversDisplay: string;
  totalBallsBowled: number;
  totalMaidens: number;
  totalRunsConceded: number;
  totalWickets: number;
  fiveWicketHauls: number;
  bestBowling: string;
  economyRate: number;
  bowlingAverage: number;
  bowlingStrikeRate: number;
}

export interface MLRegressionResult {
  predictedRuns: number;
  predictedStrikeRate: number;
  predictedWickets: number;
  predictedEconomy: number;
  battingSlope: number;
  bowlingEconomySlope: number;
  battingConfidence: number;
  bowlingConfidence: number;
  formTrend: 'Improving' | 'Steady' | 'Needs Focus';
}

export interface AppStatePayload {
  players: Player[];
  matches: Match[];
  battingStats: BattingStat[];
  bowlingStats: BowlingStat[];
  aiPredictions: AIPrediction[];
}
