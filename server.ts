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

  const players: Player[] = [
    {
      id: 1,
      name: 'Gowsibalan',
      jerseyNumber: 18,
      playerRole: 'Batsman',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Medium',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/assets/aistudio/WhatsApp_Image_2026-12-16_at_10.26.31_AM_7c2e5781.jpeg',
    },
    {
      id: 2,
      name: 'Bharath',
      jerseyNumber: '007',
      playerRole: 'Bowler',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Fast',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/assets/aistudio/53579_f7efc2a2.jpg',
      careerBaseline: {
        matches: 172,
        bowlingInnings: 172,
        ballsBowled: 11742,
        maidens: 115,
        runsConceded: 9748,
        wickets: 766,
        fiveWicketHauls: 24,
        bestWickets: 7,
        bestRuns: 24,
      },
    },
    {
      id: 3,
      name: 'Ashik',
      jerseyNumber: 33,
      playerRole: 'All-Rounder',
      battingStyle: 'Left-Hand Bat',
      bowlingStyle: 'Left-Arm Orthodox Spin',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/assets/aistudio/WhatsApp_Image_2026-12-16_at_10.26.31_AM__1__c8c8137d.jpeg',
      careerBaseline: {
        matches: 242,
        battingInnings: 242,
        runs: 13526,
        ballsFaced: 14751,
        fours: 1380,
        sixes: 245,
        notOuts: 27,
        highScore: 214,
        fifties: 62,
        hundreds: 88,
      },
    },
    {
      id: 4,
      name: 'Starc',
      jerseyNumber: 7,
      playerRole: 'Wicket-Keeper',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'None',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 5,
      name: 'Dhoni',
      jerseyNumber: 77,
      playerRole: 'Batsman',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Medium',
      team: 'Chennai Titans XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
      careerBaseline: {
        matches: 342,
        battingInnings: 290,
        runs: 10350,
        ballsFaced: 11760,
        fours: 815,
        sixes: 228,
        notOuts: 82,
        highScore: 183,
        fifties: 71,
        hundreds: 10,
      },
    },
    {
      id: 6,
      name: 'Patrick',
      jerseyNumber: 30,
      playerRole: 'All-Rounder',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Fast',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 7,
      name: 'Sai',
      jerseyNumber: 23,
      playerRole: 'Bowler',
      battingStyle: 'Left-Hand Bat',
      bowlingStyle: 'Left-Arm Orthodox Spin',
      team: 'Chennai Titans XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 8,
      name: 'Vishwa',
      jerseyNumber: 10,
      playerRole: 'Batsman',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Off Spin',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 9,
      name: 'Nidhish',
      jerseyNumber: 99,
      playerRole: 'Bowler',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Fast',
      team: 'Chennai Titans XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 10,
      name: 'Styen',
      jerseyNumber: 88,
      playerRole: 'Bowler',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Express Fast',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
      careerBaseline: {
        matches: 210,
        bowlingInnings: 208,
        ballsBowled: 18420,
        maidens: 210,
        runsConceded: 14120,
        wickets: 675,
        fiveWicketHauls: 26,
        bestWickets: 7,
        bestRuns: 51,
      },
    },
    {
      id: 11,
      name: 'Karthik',
      jerseyNumber: 21,
      playerRole: 'Wicket-Keeper',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'None',
      team: 'Bengaluru Knights',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 12,
      name: 'Surya',
      jerseyNumber: 63,
      playerRole: 'Batsman',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Off Spin',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 13,
      name: 'Jadeja',
      jerseyNumber: 8,
      playerRole: 'All-Rounder',
      battingStyle: 'Left-Hand Bat',
      bowlingStyle: 'Left-Arm Orthodox Spin',
      team: 'Chennai Titans XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 14,
      name: 'Bumrah',
      jerseyNumber: 93,
      playerRole: 'Bowler',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Fast',
      team: 'Mumbai Strikers XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 15,
      name: 'Pranav',
      jerseyNumber: 45,
      playerRole: 'Batsman',
      battingStyle: 'Left-Hand Bat',
      bowlingStyle: 'Right-Arm Medium',
      team: 'Chennai Titans XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 16,
      name: 'Arjun',
      jerseyNumber: 27,
      playerRole: 'All-Rounder',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Right-Arm Leg Spin',
      team: 'Bengaluru Knights',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 17,
      name: 'Vikram',
      jerseyNumber: 14,
      playerRole: 'Bowler',
      battingStyle: 'Right-Hand Bat',
      bowlingStyle: 'Left-Arm Fast',
      team: 'Bengaluru Knights',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
    {
      id: 18,
      name: 'Kishore',
      jerseyNumber: 55,
      playerRole: 'Bowler',
      battingStyle: 'Left-Hand Bat',
      bowlingStyle: 'Left-Arm Orthodox Spin',
      team: 'Chennai Titans XI',
      avatarUrl: '/src/assets/images/player_avatar_batsman_1797396049785.jpg',
    },
  ];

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

  const matches: Match[] = [
    {
      id: 1,
      matchDate: '2026-09-12',
      opponent: 'Delhi Capitals Academy',
      venue: 'Wankhede Practice Ground',
      format: 'T20',
      result: 'Won by 18 runs',
      teamScore: '184/5',
      opponentScore: '166/8',
    },
    {
      id: 2,
      matchDate: '2026-09-20',
      opponent: 'Chennai Super Stars',
      venue: 'DY Patil Stadium',
      format: 'T20',
      result: 'Lost by 4 wickets',
      teamScore: '158/7',
      opponentScore: '161/6',
    },
    {
      id: 3,
      matchDate: '2026-10-03',
      opponent: 'Bengaluru Challengers',
      venue: 'M. Chinnaswamy Turf',
      format: 'T20',
      result: 'Won by 6 wickets',
      teamScore: '176/4',
      opponentScore: '172/9',
    },
    {
      id: 4,
      matchDate: '2026-10-15',
      opponent: 'Pune Panthers',
      venue: 'MCA Stadium Pune',
      format: 'ODI',
      result: 'Won by 34 runs',
      teamScore: '292/6',
      opponentScore: '258/10',
    },
    {
      id: 5,
      matchDate: '2026-10-28',
      opponent: 'Hyderabad Sunrisers XI',
      venue: 'Brabourne Stadium',
      format: 'T20',
      result: 'Won by 25 runs',
      teamScore: '196/4',
      opponentScore: '171/7',
    },
    {
      id: 6,
      matchDate: '2026-11-09',
      opponent: 'Kolkata Knights Club',
      venue: 'Eden Practice Oval',
      format: 'T20',
      result: 'Won by 5 wickets',
      teamScore: '169/5',
      opponentScore: '165/8',
    },
    {
      id: 7,
      matchDate: '2026-11-22',
      opponent: 'Rajasthan Royals Colts',
      venue: 'Wankhede Practice Ground',
      format: 'ODI',
      result: 'Lost by 12 runs',
      teamScore: '264/9',
      opponentScore: '276/7',
    },
    {
      id: 8,
      matchDate: '2026-12-05',
      opponent: 'Gujarat Titans Academy',
      venue: 'Narendra Modi B-Ground',
      format: 'T20',
      result: 'Won by 8 wickets',
      teamScore: '188/2',
      opponentScore: '183/6',
    },
  ];

  const battingStats: BattingStat[] = [
    // Aarav Sharma (consistent improving top-order batsman)
    { id: 1, matchId: 1, playerId: 1, runs: 48, ballsFaced: 34, fours: 6, sixes: 1, notOut: false },
    { id: 2, matchId: 2, playerId: 1, runs: 31, ballsFaced: 26, fours: 4, sixes: 0, notOut: false },
    { id: 3, matchId: 3, playerId: 1, runs: 64, ballsFaced: 42, fours: 7, sixes: 2, notOut: true },
    { id: 4, matchId: 4, playerId: 1, runs: 88, ballsFaced: 79, fours: 9, sixes: 2, notOut: false },
    { id: 5, matchId: 5, playerId: 1, runs: 72, ballsFaced: 44, fours: 8, sixes: 3, notOut: false },
    { id: 6, matchId: 6, playerId: 1, runs: 53, ballsFaced: 36, fours: 5, sixes: 2, notOut: false },
    { id: 7, matchId: 7, playerId: 1, runs: 79, ballsFaced: 71, fours: 8, sixes: 1, notOut: false },
    { id: 8, matchId: 8, playerId: 1, runs: 91, ballsFaced: 51, fours: 10, sixes: 4, notOut: true },

    // Ananya Verma (fast bowler lower-order cameos)
    { id: 9, matchId: 1, playerId: 2, runs: 12, ballsFaced: 8, fours: 2, sixes: 0, notOut: true },
    { id: 10, matchId: 2, playerId: 2, runs: 8, ballsFaced: 9, fours: 1, sixes: 0, notOut: false },
    { id: 11, matchId: 4, playerId: 2, runs: 19, ballsFaced: 16, fours: 2, sixes: 1, notOut: false },
    { id: 12, matchId: 7, playerId: 2, runs: 14, ballsFaced: 11, fours: 1, sixes: 1, notOut: true },

    // Rohan Deshmukh (all-rounder)
    { id: 13, matchId: 1, playerId: 3, runs: 39, ballsFaced: 25, fours: 4, sixes: 2, notOut: false },
    { id: 14, matchId: 2, playerId: 3, runs: 44, ballsFaced: 31, fours: 5, sixes: 1, notOut: false },
    { id: 15, matchId: 3, playerId: 3, runs: 35, ballsFaced: 22, fours: 3, sixes: 2, notOut: true },
    { id: 16, matchId: 4, playerId: 3, runs: 61, ballsFaced: 54, fours: 6, sixes: 2, notOut: false },
    { id: 17, matchId: 5, playerId: 3, runs: 52, ballsFaced: 30, fours: 4, sixes: 3, notOut: true },
    { id: 18, matchId: 6, playerId: 3, runs: 28, ballsFaced: 21, fours: 3, sixes: 1, notOut: false },
    { id: 19, matchId: 7, playerId: 3, runs: 47, ballsFaced: 42, fours: 4, sixes: 1, notOut: false },
    { id: 20, matchId: 8, playerId: 3, runs: 41, ballsFaced: 24, fours: 5, sixes: 2, notOut: true },

    // Starc (wicket-keeper finisher)
    { id: 21, matchId: 1, playerId: 4, runs: 42, ballsFaced: 27, fours: 5, sixes: 2, notOut: true },
    { id: 22, matchId: 2, playerId: 4, runs: 22, ballsFaced: 19, fours: 2, sixes: 1, notOut: false },
    { id: 23, matchId: 3, playerId: 4, runs: 38, ballsFaced: 24, fours: 4, sixes: 1, notOut: false },
    { id: 24, matchId: 4, playerId: 4, runs: 55, ballsFaced: 48, fours: 6, sixes: 1, notOut: false },
    { id: 25, matchId: 5, playerId: 4, runs: 49, ballsFaced: 26, fours: 4, sixes: 3, notOut: true },
    { id: 26, matchId: 6, playerId: 4, runs: 33, ballsFaced: 22, fours: 3, sixes: 2, notOut: false },
    { id: 27, matchId: 7, playerId: 4, runs: 62, ballsFaced: 51, fours: 7, sixes: 2, notOut: false },
    { id: 28, matchId: 8, playerId: 4, runs: 37, ballsFaced: 20, fours: 4, sixes: 2, notOut: true },
  ];

  const bowlingStats: BowlingStat[] = [
    // Bharath (lead fast bowler, improving economy)
    { id: 1, matchId: 1, playerId: 2, overs: 4.0, maidens: 0, runsConceded: 32, wickets: 2, wides: 2, noBalls: 0 },
    { id: 2, matchId: 2, playerId: 2, overs: 4.0, maidens: 0, runsConceded: 38, wickets: 1, wides: 3, noBalls: 1 },
    { id: 3, matchId: 3, playerId: 2, overs: 4.0, maidens: 1, runsConceded: 24, wickets: 3, wides: 1, noBalls: 0 },
    { id: 4, matchId: 4, playerId: 2, overs: 9.0, maidens: 1, runsConceded: 44, wickets: 4, wides: 2, noBalls: 0 },
    { id: 5, matchId: 5, playerId: 2, overs: 4.0, maidens: 0, runsConceded: 26, wickets: 3, wides: 1, noBalls: 0 },
    { id: 6, matchId: 6, playerId: 2, overs: 4.0, maidens: 1, runsConceded: 21, wickets: 2, wides: 0, noBalls: 0 },
    { id: 7, matchId: 7, playerId: 2, overs: 10.0, maidens: 1, runsConceded: 48, wickets: 3, wides: 1, noBalls: 0 },
    { id: 8, matchId: 8, playerId: 2, overs: 4.0, maidens: 1, runsConceded: 19, wickets: 4, wides: 1, noBalls: 0 },

    // Ashik (left-arm orthodox spinner)
    { id: 9, matchId: 1, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 27, wickets: 2, wides: 1, noBalls: 0 },
    { id: 10, matchId: 2, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 31, wickets: 1, wides: 0, noBalls: 0 },
    { id: 11, matchId: 3, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 28, wickets: 2, wides: 1, noBalls: 0 },
    { id: 12, matchId: 4, playerId: 3, overs: 8.0, maidens: 0, runsConceded: 42, wickets: 2, wides: 0, noBalls: 0 },
    { id: 13, matchId: 5, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 29, wickets: 2, wides: 1, noBalls: 0 },
    { id: 14, matchId: 6, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 23, wickets: 3, wides: 0, noBalls: 0 },
    { id: 15, matchId: 7, playerId: 3, overs: 9.0, maidens: 1, runsConceded: 46, wickets: 2, wides: 1, noBalls: 0 },
    { id: 16, matchId: 8, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 25, wickets: 1, wides: 0, noBalls: 0 },

    // Gowsibalan (part-time medium pace)
    { id: 17, matchId: 4, playerId: 1, overs: 4.0, maidens: 0, runsConceded: 26, wickets: 1, wides: 1, noBalls: 0 },
    { id: 18, matchId: 7, playerId: 1, overs: 3.0, maidens: 0, runsConceded: 21, wickets: 0, wides: 1, noBalls: 0 },
  ];

  // Populate historical match stats for players 5..18 so every squad member has rich analytics
  let nextBatId = battingStats.length + 1;
  let nextBowlId = bowlingStats.length + 1;
  for (const p of players.filter((pl) => pl.id >= 5)) {
    const seedOffset = p.id * 3;
    const isBatsman = p.playerRole === 'Batsman' || p.playerRole === 'Wicket-Keeper';
    const isAllRounder = p.playerRole === 'All-Rounder';
    const isBowler = p.playerRole === 'Bowler';

    matches.forEach((m, idx) => {
      const isOdi = m.format === 'ODI';
      if (isBatsman || isAllRounder || (isBowler && idx % 2 === 0)) {
        const baseRuns = isBatsman ? 42 : isAllRounder ? 34 : 11;
        const runs = baseRuns + ((seedOffset + idx * 11) % (isBowler ? 14 : 46));
        const balls = Math.max(6, Math.round(runs * (isOdi ? 0.92 : 0.72)) + (idx % 4));
        battingStats.push({
          id: nextBatId++,
          matchId: m.id,
          playerId: p.id,
          runs,
          ballsFaced: balls,
          fours: Math.max(1, Math.floor(runs / 10)),
          sixes: Math.floor(runs / 24),
          notOut: (p.id + idx) % 4 === 0,
        });
      }

      if (isBowler || isAllRounder) {
        const overs = isOdi ? (isBowler ? 9.0 : 7.0) : 4.0;
        const wickets = isBowler
          ? ((p.id + idx) % 4) + 1
          : (p.id + idx) % 3;
        const runsConceded = Math.round(overs * (5.2 + ((p.id + idx) % 4) * 0.75));
        bowlingStats.push({
          id: nextBowlId++,
          matchId: m.id,
          playerId: p.id,
          overs,
          maidens: isBowler && idx % 3 === 0 ? 1 : 0,
          runsConceded,
          wickets,
          wides: (p.id + idx) % 3,
          noBalls: (p.id + idx) % 5 === 0 ? 1 : 0,
        });
      }
    });
  }

  const aiPredictions: AIPrediction[] = [
    {
      id: 1,
      playerId: 1,
      createdAt: now,
      predictedRuns: 78,
      predictedStrikeRate: 152.4,
      predictedWickets: 0.5,
      predictedEconomy: 6.7,
      battingConfidence: 87,
      bowlingConfidence: 64,
      formTrend: 'Improving',
      strengths: [
        'High boundary conversion rate in powerplay overs (57 fours across 8 innings)',
        'Consistent strike rotation between overs 7–15 keeping strike rate above 135',
        'Strong ability to anchor innings through to unbeaten finishes',
      ],
      weaknesses: [
        'Occasional slow starts against tight spin in middle-overs T20 phases',
        'Limited bowling impact when used as a 6th bowling option',
      ],
      bowlingSuggestions: [
        'Focus on hitting a hard top-of-off length to contain runs when brought on as a partnership breaker',
        'Develop an off-cutter variation for the middle overs on slower tracks',
      ],
      battingSuggestions: [
        'Target deep mid-wicket sweeps earlier against left-arm orthodox spin',
        'Maintain current shot selection discipline in the first 10 balls faced',
      ],
      tacticalSummary:
        'Gowsibalan is on an upward scoring trajectory (+5.4 runs/match slope). Linear regression projects 78 runs at a 152.4 strike rate in his next outing.',
    },
    {
      id: 2,
      playerId: 2,
      createdAt: now,
      predictedRuns: 14,
      predictedStrikeRate: 122.0,
      predictedWickets: 3.3,
      predictedEconomy: 5.2,
      battingConfidence: 68,
      bowlingConfidence: 89,
      formTrend: 'Improving',
      strengths: [
        'Elite career strike bowler with 788 total wickets and 24 five-wicket hauls',
        'Consistent maiden-over discipline building early scoreboard pressure',
        'Sharp economy drop from 9.50 in Match 2 down to 4.75 in Match 8',
      ],
      weaknesses: [
        'Occasional wide-ball drift down the leg side when searching for early swing',
        'Lower-order batting strike rotation under death-over pressure',
      ],
      bowlingSuggestions: [
        'Deploy wide yorkers outside off-stump during death overs (17–20) to keep economy under 5.8',
        'Use a scrambled-seam back-of-a-length delivery as a surprise change-up against set batters',
        'Trim wide deliveries from 1.4/match down to under 0.5/match via wrist alignment drills',
      ],
      battingSuggestions: [
        'Practice single-off-the-pad rotation to get top-order partners back on strike',
      ],
      tacticalSummary:
        'Bharath has 788 career wickets with 24 five-wicket hauls and an improving recent economy slope (-0.42 RPO per match). Projected for 3+ wickets at an economy near 5.20.',
    },
    {
      id: 3,
      playerId: 3,
      createdAt: now,
      predictedRuns: 46,
      predictedStrikeRate: 148.5,
      predictedWickets: 1.9,
      predictedEconomy: 6.45,
      battingConfidence: 84,
      bowlingConfidence: 81,
      formTrend: 'Steady',
      strengths: [
        'Prolific career run-scorer with 13,873 runs and 88 centuries across all formats',
        'High-impact middle-order acceleration paired with dependable left-arm orthodox spin',
        'Consistent boundary hitting with 14 sixes in his last 8 matches',
      ],
      weaknesses: [
        'Occasional loss of wicket in the 40s during recent T20 middle overs',
        'Slight economy spike when bowling against aggressive right-handers in powerplay',
      ],
      bowlingSuggestions: [
        'Vary pace between 82–88 km/h into the pitch to force miscued lofted shots',
        'Attack the stumps with arm-ball variations against batters stepping down the track',
      ],
      battingSuggestions: [
        'Convert recent 40+ starts into big unbeaten 75+ innings by pacing overs 11–14',
        'Use lofted extra-cover drives selectively against pace off the back foot',
      ],
      tacticalSummary:
        'Ashik brings immense experience with 13,873 career runs and 88 centuries alongside reliable spin spells. Projected for 46 runs and ~2 wickets in the upcoming fixture.',
    },
  ];

  return { users, players, matches, battingStats, bowlingStats, aiPredictions };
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
