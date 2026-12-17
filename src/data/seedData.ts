import type {
  AIPrediction,
  AppStatePayload,
  BattingStat,
  BowlingStat,
  Match,
  Player,
} from '../types/cricket';

export function createInitialCricketData(): AppStatePayload {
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
    // Gowsibalan
    { id: 1, matchId: 1, playerId: 1, runs: 48, ballsFaced: 34, fours: 6, sixes: 1, notOut: false },
    { id: 2, matchId: 2, playerId: 1, runs: 31, ballsFaced: 26, fours: 4, sixes: 0, notOut: false },
    { id: 3, matchId: 3, playerId: 1, runs: 64, ballsFaced: 42, fours: 7, sixes: 2, notOut: true },
    { id: 4, matchId: 4, playerId: 1, runs: 88, ballsFaced: 79, fours: 9, sixes: 2, notOut: false },
    { id: 5, matchId: 5, playerId: 1, runs: 72, ballsFaced: 44, fours: 8, sixes: 3, notOut: false },
    { id: 6, matchId: 6, playerId: 1, runs: 53, ballsFaced: 36, fours: 5, sixes: 2, notOut: false },
    { id: 7, matchId: 7, playerId: 1, runs: 79, ballsFaced: 71, fours: 8, sixes: 1, notOut: false },
    { id: 8, matchId: 8, playerId: 1, runs: 91, ballsFaced: 51, fours: 10, sixes: 4, notOut: true },

    // Bharath
    { id: 9, matchId: 1, playerId: 2, runs: 12, ballsFaced: 8, fours: 2, sixes: 0, notOut: true },
    { id: 10, matchId: 2, playerId: 2, runs: 8, ballsFaced: 9, fours: 1, sixes: 0, notOut: false },
    { id: 11, matchId: 4, playerId: 2, runs: 19, ballsFaced: 16, fours: 2, sixes: 1, notOut: false },
    { id: 12, matchId: 7, playerId: 2, runs: 14, ballsFaced: 11, fours: 1, sixes: 1, notOut: true },

    // Ashik
    { id: 13, matchId: 1, playerId: 3, runs: 39, ballsFaced: 25, fours: 4, sixes: 2, notOut: false },
    { id: 14, matchId: 2, playerId: 3, runs: 44, ballsFaced: 31, fours: 5, sixes: 1, notOut: false },
    { id: 15, matchId: 3, playerId: 3, runs: 35, ballsFaced: 22, fours: 3, sixes: 2, notOut: true },
    { id: 16, matchId: 4, playerId: 3, runs: 61, ballsFaced: 54, fours: 6, sixes: 2, notOut: false },
    { id: 17, matchId: 5, playerId: 3, runs: 52, ballsFaced: 30, fours: 4, sixes: 3, notOut: true },
    { id: 18, matchId: 6, playerId: 3, runs: 28, ballsFaced: 21, fours: 3, sixes: 1, notOut: false },
    { id: 19, matchId: 7, playerId: 3, runs: 47, ballsFaced: 42, fours: 4, sixes: 1, notOut: false },
    { id: 20, matchId: 8, playerId: 3, runs: 41, ballsFaced: 24, fours: 5, sixes: 2, notOut: true },

    // Starc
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
    // Bharath
    { id: 1, matchId: 1, playerId: 2, overs: 4.0, maidens: 0, runsConceded: 32, wickets: 2, wides: 2, noBalls: 0 },
    { id: 2, matchId: 2, playerId: 2, overs: 4.0, maidens: 0, runsConceded: 38, wickets: 1, wides: 3, noBalls: 1 },
    { id: 3, matchId: 3, playerId: 2, overs: 4.0, maidens: 1, runsConceded: 24, wickets: 3, wides: 1, noBalls: 0 },
    { id: 4, matchId: 4, playerId: 2, overs: 9.0, maidens: 1, runsConceded: 44, wickets: 4, wides: 2, noBalls: 0 },
    { id: 5, matchId: 5, playerId: 2, overs: 4.0, maidens: 0, runsConceded: 26, wickets: 3, wides: 1, noBalls: 0 },
    { id: 6, matchId: 6, playerId: 2, overs: 4.0, maidens: 1, runsConceded: 21, wickets: 2, wides: 0, noBalls: 0 },
    { id: 7, matchId: 7, playerId: 2, overs: 10.0, maidens: 1, runsConceded: 48, wickets: 3, wides: 1, noBalls: 0 },
    { id: 8, matchId: 8, playerId: 2, overs: 4.0, maidens: 1, runsConceded: 19, wickets: 4, wides: 1, noBalls: 0 },

    // Ashik
    { id: 9, matchId: 1, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 27, wickets: 2, wides: 1, noBalls: 0 },
    { id: 10, matchId: 2, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 31, wickets: 1, wides: 0, noBalls: 0 },
    { id: 11, matchId: 3, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 28, wickets: 2, wides: 1, noBalls: 0 },
    { id: 12, matchId: 4, playerId: 3, overs: 8.0, maidens: 0, runsConceded: 42, wickets: 2, wides: 0, noBalls: 0 },
    { id: 13, matchId: 5, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 29, wickets: 2, wides: 1, noBalls: 0 },
    { id: 14, matchId: 6, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 23, wickets: 3, wides: 0, noBalls: 0 },
    { id: 15, matchId: 7, playerId: 3, overs: 9.0, maidens: 1, runsConceded: 46, wickets: 2, wides: 1, noBalls: 0 },
    { id: 16, matchId: 8, playerId: 3, overs: 4.0, maidens: 0, runsConceded: 25, wickets: 1, wides: 0, noBalls: 0 },

    // Gowsibalan
    { id: 17, matchId: 4, playerId: 1, overs: 4.0, maidens: 0, runsConceded: 26, wickets: 1, wides: 1, noBalls: 0 },
    { id: 18, matchId: 7, playerId: 1, overs: 3.0, maidens: 0, runsConceded: 21, wickets: 0, wides: 1, noBalls: 0 },
  ];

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

  return { players, matches, battingStats, bowlingStats, aiPredictions };
}
