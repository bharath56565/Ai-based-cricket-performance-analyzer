import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import type {
  AIPrediction,
  BattingStat,
  BowlingStat,
  Match,
  Player,
  User,
} from './src/types/cricket';
import {
  aggregatePlayerStats,
  calculateBattingStrikeRate,
  calculateEconomyRate,
  runMLPerformancePredictor,
} from './src/utils/cricketMath';
import { createInitialCricketData } from './src/data/seedData';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.resolve(DATA_DIR, 'cricket_db.json');

interface StoredUser extends User {
  passwordHash: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  players: Player[];
  matches: Match[];
  battingStats: BattingStat[];
  bowlingStats: BowlingStat[];
  aiPredictions: AIPrediction[];
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const keyBuffer = Buffer.from(key, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(keyBuffer, derived);
}

function createSeedDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  const initial = createInitialCricketData();

  const users: StoredUser[] = [
    {
      id: 1,
      username: 'admin',
      email: 'coach@cricketai.local',
      fullName: 'Head Coach (Admin)',
      role: 'admin',
      createdAt: now,
      passwordHash: hashPassword('admin123'),
    },
    {
      id: 2,
      username: 'gowsibalan',
      email: 'gowsibalan@cricketai.local',
      fullName: 'Gowsibalan',
      role: 'player',
      playerId: 1,
      createdAt: now,
      passwordHash: hashPassword('player123'),
    },
    {
      id: 3,
      username: 'bharath',
      email: 'bharath@cricketai.local',
      fullName: 'Bharath',
      role: 'player',
      playerId: 2,
      createdAt: now,
      passwordHash: hashPassword('player123'),
    },
    {
      id: 4,
      username: 'ashik',
      email: 'ashik@cricketai.local',
      fullName: 'Ashik',
      role: 'player',
      playerId: 3,
      createdAt: now,
      passwordHash: hashPassword('player123'),
    },
  ];

  return { users, ...initial };
}

function loadDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function saveDatabase(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

function sanitizeUser(u: StoredUser): User {
  const { passwordHash: _removed, ...rest } = u;
  return rest;
}

function nextId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

const aiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

async function startServer() {
  const app = express();
  app.use(express.json());

  // Health & state endpoint
  app.get('/api/state', (_req: Request, res: Response) => {
    const db = loadDatabase();
    res.json({
      players: db.players,
      matches: db.matches,
      battingStats: db.battingStats,
      bowlingStats: db.bowlingStats,
      aiPredictions: db.aiPredictions,
    });
  });

  // Auth: Login (Admin or Player)
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const db = loadDatabase();
    const user = db.users.find(
      (u) =>
        u.username.toLowerCase() === username.trim().toLowerCase() ||
        u.email.toLowerCase() === username.trim().toLowerCase()
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }

    res.json({ user: sanitizeUser(user) });
  });

  // Auth: Player Registration
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const {
      username,
      email,
      password,
      fullName,
      jerseyNumber,
      playerRole,
      battingStyle,
      bowlingStyle,
      team,
    } = req.body as {
      username?: string;
      email?: string;
      password?: string;
      fullName?: string;
      jerseyNumber?: number;
      playerRole?: Player['playerRole'];
      battingStyle?: string;
      bowlingStyle?: string;
      team?: string;
    };

    if (!username || !email || !password || !fullName) {
      res.status(400).json({ error: 'Full name, username, email, and password are required.' });
      return;
    }

    const db = loadDatabase();
    const exists = db.users.some(
      (u) =>
        u.username.toLowerCase() === username.trim().toLowerCase() ||
        u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (exists) {
      res.status(409).json({ error: 'Username or email is already registered.' });
      return;
    }

    const playerId = nextId(db.players);
    const isBowler = playerRole === 'Bowler';
    const newPlayer: Player = {
      id: playerId,
      name: fullName.trim(),
      jerseyNumber: Number(jerseyNumber) || 24,
      playerRole: playerRole || 'All-Rounder',
      battingStyle: battingStyle || 'Right-Hand Bat',
      bowlingStyle: bowlingStyle || 'Right-Arm Medium',
      team: team?.trim() || 'Mumbai Strikers XI',
      avatarUrl: isBowler
        ? '/src/assets/images/player_avatar_bowler_1797396050579.jpg'
        : '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    };

    const newUser: StoredUser = {
      id: nextId(db.users),
      username: username.trim(),
      email: email.trim(),
      fullName: fullName.trim(),
      role: 'player',
      playerId,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(password),
    };

    db.players.push(newPlayer);
    db.users.push(newUser);
    saveDatabase(db);

    res.status(201).json({
      user: sanitizeUser(newUser),
      player: newPlayer,
    });
  });

  // Create Match + optional Batting/Bowling entry
  app.post('/api/matches', (req: Request, res: Response) => {
    const {
      matchDate,
      opponent,
      venue,
      format,
      result,
      teamScore,
      opponentScore,
      playerEntry,
    } = req.body as {
      matchDate?: string;
      opponent?: string;
      venue?: string;
      format?: Match['format'];
      result?: string;
      teamScore?: string;
      opponentScore?: string;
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
    };

    if (!matchDate || !opponent || !venue || !format) {
      res.status(400).json({ error: 'Match date, opponent, venue, and format are required.' });
      return;
    }

    const db = loadDatabase();
    const matchId = nextId(db.matches);
    const newMatch: Match = {
      id: matchId,
      matchDate,
      opponent: opponent.trim(),
      venue: venue.trim(),
      format,
      result: result?.trim() || 'Completed',
      teamScore: teamScore?.trim() || '—',
      opponentScore: opponentScore?.trim() || '—',
    };
    db.matches.push(newMatch);

    let createdBat: BattingStat | null = null;
    let createdBowl: BowlingStat | null = null;

    if (playerEntry && playerEntry.playerId) {
      if (playerEntry.batted) {
        createdBat = {
          id: nextId(db.battingStats),
          matchId,
          playerId: Number(playerEntry.playerId),
          runs: Math.max(0, Number(playerEntry.runs) || 0),
          ballsFaced: Math.max(0, Number(playerEntry.ballsFaced) || 0),
          fours: Math.max(0, Number(playerEntry.fours) || 0),
          sixes: Math.max(0, Number(playerEntry.sixes) || 0),
          notOut: Boolean(playerEntry.notOut),
        };
        db.battingStats.push(createdBat);
      }
      if (playerEntry.bowled && Number(playerEntry.overs) > 0) {
        createdBowl = {
          id: nextId(db.bowlingStats),
          matchId,
          playerId: Number(playerEntry.playerId),
          overs: Math.max(0.1, Number(playerEntry.overs) || 1),
          maidens: Math.max(0, Number(playerEntry.maidens) || 0),
          runsConceded: Math.max(0, Number(playerEntry.runsConceded) || 0),
          wickets: Math.max(0, Number(playerEntry.wickets) || 0),
          wides: Math.max(0, Number(playerEntry.wides) || 0),
          noBalls: Math.max(0, Number(playerEntry.noBalls) || 0),
        };
        db.bowlingStats.push(createdBowl);
      }
    }

    saveDatabase(db);
    res.status(201).json({
      match: newMatch,
      battingStat: createdBat,
      bowlingStat: createdBowl,
    });
  });

  // Delete Match (cascades batting & bowling stats)
  app.delete('/api/matches/:id', (req: Request, res: Response) => {
    const matchId = Number(req.params.id);
    const db = loadDatabase();
    const exists = db.matches.some((m) => m.id === matchId);
    if (!exists) {
      res.status(404).json({ error: 'Match not found.' });
      return;
    }
    db.matches = db.matches.filter((m) => m.id !== matchId);
    db.battingStats = db.battingStats.filter((b) => b.matchId !== matchId);
    db.bowlingStats = db.bowlingStats.filter((b) => b.matchId !== matchId);
    saveDatabase(db);
    res.json({ deletedId: matchId });
  });

  // Add individual player performance to an existing match
  app.post('/api/stats/log', (req: Request, res: Response) => {
    const {
      matchId,
      playerId,
      batted,
      runs,
      ballsFaced,
      fours,
      sixes,
      notOut,
      bowled,
      overs,
      maidens,
      runsConceded,
      wickets,
      wides,
      noBalls,
    } = req.body as {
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
    };

    const db = loadDatabase();
    const match = db.matches.find((m) => m.id === Number(matchId));
    const player = db.players.find((p) => p.id === Number(playerId));
    if (!match || !player) {
      res.status(404).json({ error: 'Match or player not found.' });
      return;
    }

    let battingStat: BattingStat | null = null;
    let bowlingStat: BowlingStat | null = null;

    if (batted) {
      battingStat = {
        id: nextId(db.battingStats),
        matchId: Number(matchId),
        playerId: Number(playerId),
        runs: Math.max(0, Number(runs) || 0),
        ballsFaced: Math.max(0, Number(ballsFaced) || 0),
        fours: Math.max(0, Number(fours) || 0),
        sixes: Math.max(0, Number(sixes) || 0),
        notOut: Boolean(notOut),
      };
      db.battingStats.push(battingStat);
    }

    if (bowled && Number(overs) > 0) {
      bowlingStat = {
        id: nextId(db.bowlingStats),
        matchId: Number(matchId),
        playerId: Number(playerId),
        overs: Math.max(0.1, Number(overs) || 1),
        maidens: Math.max(0, Number(maidens) || 0),
        runsConceded: Math.max(0, Number(runsConceded) || 0),
        wickets: Math.max(0, Number(wickets) || 0),
        wides: Math.max(0, Number(wides) || 0),
        noBalls: Math.max(0, Number(noBalls) || 0),
      };
      db.bowlingStats.push(bowlingStat);
    }

    saveDatabase(db);
    res.status(201).json({ battingStat, bowlingStat });
  });

  // AI-Based Performance Prediction & Gemini Tactical Analysis
  app.post('/api/ai/predict/:playerId', async (req: Request, res: Response) => {
    const playerId = Number(req.params.playerId);
    const db = loadDatabase();
    const player = db.players.find((p) => p.id === playerId);
    if (!player) {
      res.status(404).json({ error: 'Player not found.' });
      return;
    }

    const aggregated = aggregatePlayerStats(
      playerId,
      db.matches,
      db.battingStats,
      db.bowlingStats,
      player
    );
    const mlResult = runMLPerformancePredictor(
      playerId,
      db.matches,
      db.battingStats,
      db.bowlingStats
    );

    const recentBatting = db.battingStats
      .filter((b) => b.playerId === playerId)
      .slice(-6)
      .map((b) => ({
        runs: b.runs,
        balls: b.ballsFaced,
        sr: calculateBattingStrikeRate(b.runs, b.ballsFaced),
        fours: b.fours,
        sixes: b.sixes,
        notOut: b.notOut,
      }));

    const recentBowling = db.bowlingStats
      .filter((b) => b.playerId === playerId)
      .slice(-6)
      .map((b) => ({
        overs: b.overs,
        maidens: b.maidens,
        runsConceded: b.runsConceded,
        wickets: b.wickets,
        economy: calculateEconomyRate(b.runsConceded, b.overs),
        wides: b.wides,
        noBalls: b.noBalls,
      }));

    if (!aiClient) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in the server environment. Statistical ML regression was computed, but AI coaching requires a valid GEMINI_API_KEY in Settings > Secrets.',
        mlResult,
      });
      return;
    }

    try {
      const prompt = `Analyze this cricket player's historical statistics and machine learning linear regression forecast, then provide actionable coaching insights.

Player Profile:
- Name: ${player.name}
- Role: ${player.playerRole}
- Batting Style: ${player.battingStyle}
- Bowling Style: ${player.bowlingStyle}

Career Aggregated Stats:
- Matches Played: ${aggregated.matchesPlayed}
- Batting: ${aggregated.totalRuns} runs, Avg ${aggregated.battingAverage}, Strike Rate ${aggregated.battingStrikeRate}, High Score ${aggregated.highScore}, 50s/100s: ${aggregated.fifties}/${aggregated.hundreds}
- Bowling: ${aggregated.totalOversDisplay} overs, ${aggregated.totalWickets} wickets, ${aggregated.fiveWicketHauls} five-wicket hauls, Runs Conceded ${aggregated.totalRunsConceded}, Economy ${aggregated.economyRate}, Bowling Avg ${aggregated.bowlingAverage}, Bowling SR ${aggregated.bowlingStrikeRate}, Best ${aggregated.bestBowling}

Recent Batting Innings: ${JSON.stringify(recentBatting)}
Recent Bowling Spells: ${JSON.stringify(recentBowling)}

ML Regression Next-Match Forecast:
- Predicted Runs: ${mlResult.predictedRuns} (slope: ${mlResult.battingSlope}/match, confidence: ${mlResult.battingConfidence}%)
- Predicted Strike Rate: ${mlResult.predictedStrikeRate}
- Predicted Wickets: ${mlResult.predictedWickets}
- Predicted Economy Rate: ${mlResult.predictedEconomy} (slope: ${mlResult.bowlingEconomySlope}/match, confidence: ${mlResult.bowlingConfidence}%)
- Form Trend: ${mlResult.formTrend}

Provide concrete, cricket-specific strengths, weaknesses, bowling improvement suggestions (analyzing economy rate, wickets, runs, overs), batting improvement suggestions, and a concise 2-sentence tactical summary.`;

      const interaction = await aiClient.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction:
          'You are an elite international cricket performance analyst and bowling/batting coach. Base every insight strictly on the player data provided. Keep each bullet concise, practical, and specific to cricket.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              strengths: {
                type: 'array',
                items: { type: 'string' },
                description: '2 to 4 concrete strengths backed by the stats.',
              },
              weaknesses: {
                type: 'array',
                items: { type: 'string' },
                description: '2 to 3 concrete weaknesses or risk areas.',
              },
              bowlingSuggestions: {
                type: 'array',
                items: { type: 'string' },
                description:
                  '2 to 4 actionable bowling improvement drills/tactics covering economy rate, wickets, runs, and overs.',
              },
              battingSuggestions: {
                type: 'array',
                items: { type: 'string' },
                description: '2 to 3 actionable batting improvement suggestions.',
              },
              tacticalSummary: {
                type: 'string',
                description: 'Concise 2-sentence match readiness summary.',
              },
            },
            required: [
              'strengths',
              'weaknesses',
              'bowlingSuggestions',
              'battingSuggestions',
              'tacticalSummary',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
        strengths?: string[];
        weaknesses?: string[];
        bowlingSuggestions?: string[];
        battingSuggestions?: string[];
        tacticalSummary?: string;
      };

      const prediction: AIPrediction = {
        id: nextId(db.aiPredictions),
        playerId,
        createdAt: new Date().toISOString(),
        predictedRuns: mlResult.predictedRuns,
        predictedStrikeRate: mlResult.predictedStrikeRate,
        predictedWickets: mlResult.predictedWickets,
        predictedEconomy: mlResult.predictedEconomy,
        battingConfidence: mlResult.battingConfidence,
        bowlingConfidence: mlResult.bowlingConfidence,
        formTrend: mlResult.formTrend,
        strengths: parsed.strengths ?? [],
        weaknesses: parsed.weaknesses ?? [],
        bowlingSuggestions: parsed.bowlingSuggestions ?? [],
        battingSuggestions: parsed.battingSuggestions ?? [],
        tacticalSummary:
          parsed.tacticalSummary ??
          `Projected ${mlResult.predictedRuns} runs and ${mlResult.predictedWickets} wickets next match.`,
      };

      db.aiPredictions.push(prediction);
      saveDatabase(db);

      res.json({ prediction, mlResult });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate Gemini AI analysis.';
      res.status(502).json({
        error: `AI analysis error: ${message}`,
        mlResult,
      });
    }
  });

  // Reset sample database endpoint (helpful for testing)
  app.post('/api/admin/reset-sample', (_req: Request, res: Response) => {
    const seed = createSeedDatabase();
    saveDatabase(seed);
    res.json({
      players: seed.players,
      matches: seed.matches,
      battingStats: seed.battingStats,
      bowlingStats: seed.bowlingStats,
      aiPredictions: seed.aiPredictions,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Cricket Performance Analyzer server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
