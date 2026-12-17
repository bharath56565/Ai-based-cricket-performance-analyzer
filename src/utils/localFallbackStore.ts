import type {
  AIPrediction,
  AppStatePayload,
  BattingStat,
  BowlingStat,
  Match,
  Player,
  PlayerRole,
  User,
} from '../types/cricket';
import { createInitialCricketData } from '../data/seedData';
import { aggregatePlayerStats, runMLPerformancePredictor } from './cricketMath';

const LOCAL_STATE_KEY = 'cricketpulse_state_v1';
const LOCAL_USERS_KEY = 'cricketpulse_users_v1';

interface LocalStoredUser extends User {
  password: string;
}

function getDefaultLocalUsers(): LocalStoredUser[] {
  const now = new Date().toISOString();
  return [
    {
      id: 1,
      username: 'admin',
      email: 'coach@cricketai.local',
      fullName: 'Head Coach (Admin)',
      role: 'admin',
      createdAt: now,
      password: 'admin123',
    },
    {
      id: 2,
      username: 'gowsibalan',
      email: 'gowsibalan@cricketai.local',
      fullName: 'Gowsibalan',
      role: 'player',
      playerId: 1,
      createdAt: now,
      password: 'player123',
    },
    {
      id: 3,
      username: 'bharath',
      email: 'bharath@cricketai.local',
      fullName: 'Bharath',
      role: 'player',
      playerId: 2,
      createdAt: now,
      password: 'player123',
    },
    {
      id: 4,
      username: 'ashik',
      email: 'ashik@cricketai.local',
      fullName: 'Ashik',
      role: 'player',
      playerId: 3,
      createdAt: now,
      password: 'player123',
    },
  ];
}

export function loadLocalState(): AppStatePayload {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppStatePayload;
      if (Array.isArray(parsed.players) && parsed.players.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const initial = createInitialCricketData();
  saveLocalState(initial);
  return initial;
}

export function saveLocalState(state: AppStatePayload): void {
  try {
    localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetLocalState(): AppStatePayload {
  const initial = createInitialCricketData();
  saveLocalState(initial);
  return initial;
}

function loadLocalUsers(): LocalStoredUser[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalStoredUser[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  const defaults = getDefaultLocalUsers();
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(defaults));
  } catch {
    // Ignore
  }
  return defaults;
}

function nextId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

export async function isJsonResponse(res: Response): Promise<boolean> {
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json');
}

export function localLogin(username: string, password: string): { user?: User; error?: string } {
  const users = loadLocalUsers();
  const found = users.find(
    (u) =>
      u.username.toLowerCase() === username.trim().toLowerCase() ||
      u.email.toLowerCase() === username.trim().toLowerCase()
  );
  if (!found || found.password !== password) {
    return { error: 'Invalid username/email or password.' };
  }
  const { password: _pwd, ...safeUser } = found;
  return { user: safeUser };
}

export function localRegister(payload: {
  username: string;
  email: string;
  password: string;
  fullName: string;
  jerseyNumber: number | string;
  playerRole: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  team: string;
}): { user?: User; player?: Player; error?: string } {
  const users = loadLocalUsers();
  const exists = users.some(
    (u) =>
      u.username.toLowerCase() === payload.username.trim().toLowerCase() ||
      u.email.toLowerCase() === payload.email.trim().toLowerCase()
  );
  if (exists) {
    return { error: 'Username or email is already registered.' };
  }

  const state = loadLocalState();
  const playerId = nextId(state.players);
  const newPlayer: Player = {
    id: playerId,
    name: payload.fullName.trim(),
    jerseyNumber: payload.jerseyNumber || 24,
    playerRole: payload.playerRole || 'All-Rounder',
    battingStyle: payload.battingStyle || 'Right-Hand Bat',
    bowlingStyle: payload.bowlingStyle || 'Right-Arm Medium',
    team: payload.team?.trim() || 'Mumbai Strikers XI',
    avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
  };
  state.players.push(newPlayer);
  saveLocalState(state);

  const newUser: LocalStoredUser = {
    id: nextId(users),
    username: payload.username.trim(),
    email: payload.email.trim(),
    fullName: payload.fullName.trim(),
    role: 'player',
    playerId,
    createdAt: new Date().toISOString(),
    password: payload.password,
  };
  users.push(newUser);
  try {
    localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore
  }
  const { password: _pwd, ...safeUser } = newUser;
  return { user: safeUser, player: newPlayer };
}

export function localCreateMatch(body: {
  matchDate: string;
  opponent: string;
  venue: string;
  format: Match['format'];
  result: string;
  teamScore: string;
  opponentScore: string;
  playerEntry?: {
    playerId: number;
    batted: boolean;
    runs: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    notOut: boolean;
    bowled: boolean;
    overs: number;
    maidens: number;
    runsConceded: number;
    wickets: number;
    wides: number;
    noBalls: number;
  };
}): void {
  const state = loadLocalState();
  const matchId = nextId(state.matches);
  state.matches.push({
    id: matchId,
    matchDate: body.matchDate,
    opponent: body.opponent.trim(),
    venue: body.venue.trim(),
    format: body.format,
    result: body.result.trim() || 'Completed',
    teamScore: body.teamScore.trim() || '—',
    opponentScore: body.opponentScore.trim() || '—',
  });

  const entry = body.playerEntry;
  if (entry && entry.playerId) {
    if (entry.batted) {
      const bat: BattingStat = {
        id: nextId(state.battingStats),
        matchId,
        playerId: Number(entry.playerId),
        runs: Math.max(0, Number(entry.runs) || 0),
        ballsFaced: Math.max(0, Number(entry.ballsFaced) || 0),
        fours: Math.max(0, Number(entry.fours) || 0),
        sixes: Math.max(0, Number(entry.sixes) || 0),
        notOut: Boolean(entry.notOut),
      };
      state.battingStats.push(bat);
    }
    if (entry.bowled && Number(entry.overs) > 0) {
      const bowl: BowlingStat = {
        id: nextId(state.bowlingStats),
        matchId,
        playerId: Number(entry.playerId),
        overs: Math.max(0.1, Number(entry.overs) || 1),
        maidens: Math.max(0, Number(entry.maidens) || 0),
        runsConceded: Math.max(0, Number(entry.runsConceded) || 0),
        wickets: Math.max(0, Number(entry.wickets) || 0),
        wides: Math.max(0, Number(entry.wides) || 0),
        noBalls: Math.max(0, Number(entry.noBalls) || 0),
      };
      state.bowlingStats.push(bowl);
    }
  }
  saveLocalState(state);
}

export function localDeleteMatch(matchId: number): void {
  const state = loadLocalState();
  state.matches = state.matches.filter((m) => m.id !== matchId);
  state.battingStats = state.battingStats.filter((b) => b.matchId !== matchId);
  state.bowlingStats = state.bowlingStats.filter((b) => b.matchId !== matchId);
  saveLocalState(state);
}

export function localLogStats(body: {
  matchId: number;
  playerId: number;
  batted: boolean;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  notOut: boolean;
  bowled: boolean;
  overs: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
}): void {
  const state = loadLocalState();
  if (body.batted) {
    state.battingStats.push({
      id: nextId(state.battingStats),
      matchId: Number(body.matchId),
      playerId: Number(body.playerId),
      runs: Math.max(0, Number(body.runs) || 0),
      ballsFaced: Math.max(0, Number(body.ballsFaced) || 0),
      fours: Math.max(0, Number(body.fours) || 0),
      sixes: Math.max(0, Number(body.sixes) || 0),
      notOut: Boolean(body.notOut),
    });
  }
  if (body.bowled && Number(body.overs) > 0) {
    state.bowlingStats.push({
      id: nextId(state.bowlingStats),
      matchId: Number(body.matchId),
      playerId: Number(body.playerId),
      overs: Math.max(0.1, Number(body.overs) || 1),
      maidens: Math.max(0, Number(body.maidens) || 0),
      runsConceded: Math.max(0, Number(body.runsConceded) || 0),
      wickets: Math.max(0, Number(body.wickets) || 0),
      wides: Math.max(0, Number(body.wides) || 0),
      noBalls: Math.max(0, Number(body.noBalls) || 0),
    });
  }
  saveLocalState(state);
}

export function localGenerateMLPrediction(playerId: number): AIPrediction | null {
  const state = loadLocalState();
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return null;

  const agg = aggregatePlayerStats(
    playerId,
    state.matches,
    state.battingStats,
    state.bowlingStats,
    player
  );
  const ml = runMLPerformancePredictor(
    playerId,
    state.matches,
    state.battingStats,
    state.bowlingStats
  );

  const strengths: string[] = [];
  if (agg.battingAverage >= 40) {
    strengths.push(
      `High batting consistency with ${agg.totalRuns.toLocaleString()} runs at an average of ${agg.battingAverage.toFixed(2)}`
    );
  }
  if (agg.battingStrikeRate >= 130) {
    strengths.push(
      `Aggressive scoring tempo maintaining a ${agg.battingStrikeRate.toFixed(1)} strike rate`
    );
  }
  if (agg.totalWickets >= 10) {
    strengths.push(
      `Proven wicket-taking impact (${agg.totalWickets.toLocaleString()} wickets at ${agg.bowlingAverage.toFixed(2)} average)`
    );
  }
  if (agg.economyRate > 0 && agg.economyRate <= 6.5) {
    strengths.push(
      `Disciplined run containment with a ${agg.economyRate.toFixed(2)} career economy rate`
    );
  }
  if (strengths.length === 0) {
    strengths.push(`Balanced multi-phase contribution across ${agg.matchesPlayed} matches`);
  }

  const weaknesses: string[] = [];
  if (agg.economyRate > 7.2) {
    weaknesses.push(
      `Economy rate (${agg.economyRate.toFixed(2)} RPO) spikes during high-pressure death overs`
    );
  }
  if (agg.battingStrikeRate > 0 && agg.battingStrikeRate < 115) {
    weaknesses.push(
      `Middle-overs strike rate (${agg.battingStrikeRate.toFixed(1)}) leaves scoring opportunities on the table`
    );
  }
  if (weaknesses.length === 0) {
    weaknesses.push('Minor boundary-conceding spells when batters target shorter square boundaries');
  }

  const bowlingSuggestions: string[] =
    agg.inningsBowled > 0
      ? [
          `Target a ${ml.predictedEconomy > 0 ? Math.max(4.5, ml.predictedEconomy - 0.4).toFixed(2) : '5.80'} economy by mixing wide yorkers with hard-length cutters`,
          'Maintain strict off-stump channel discipline in the powerplay to reduce wides',
        ]
      : ['Develop a reliable 4th-stump cutter variation for part-time middle-over spells'];

  const battingSuggestions: string[] = [
    `Aim for ${ml.predictedRuns}+ runs by rotating strike every 2 balls against spin`,
    'Capitalize on powerplay field restrictions with controlled lofted drives over extra cover',
  ];

  const prediction: AIPrediction = {
    id: nextId(state.aiPredictions),
    playerId,
    createdAt: new Date().toISOString(),
    predictedRuns: ml.predictedRuns,
    predictedStrikeRate: ml.predictedStrikeRate,
    predictedWickets: ml.predictedWickets,
    predictedEconomy: ml.predictedEconomy,
    battingConfidence: ml.battingConfidence,
    bowlingConfidence: ml.bowlingConfidence,
    formTrend: ml.formTrend,
    strengths,
    weaknesses,
    bowlingSuggestions,
    battingSuggestions,
    tacticalSummary: `${player.name} projects ${ml.predictedRuns} runs (${ml.predictedStrikeRate} SR) and ${ml.predictedWickets} wickets (${ml.predictedEconomy > 0 ? ml.predictedEconomy.toFixed(2) : '—'} economy) based on OLS linear regression across recent match data.`,
  };

  state.aiPredictions.push(prediction);
  saveLocalState(state);
  return prediction;
}
