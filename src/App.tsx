import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChartConfiguration } from 'chart.js';
import {
  Activity,
  Award,
  BarChart3,
  BrainCircuit,
  Calendar,
  Code2,
  Flame,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Target,
  Trash2,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AIPrediction,
  AppStatePayload,
  MatchFormat,
  User,
} from './types/cricket';
import {
  aggregatePlayerStats,
  calculateBattingStrikeRate,
  calculateBowlingAverage,
  calculateBowlingStrikeRate,
  calculateEconomyRate,
  runMLPerformancePredictor,
} from './utils/cricketMath';
import {
  isJsonResponse,
  loadLocalState,
  localDeleteMatch,
  localGenerateMLPrediction,
  resetLocalState,
  saveLocalState,
} from './utils/localFallbackStore';
import { ChartCanvas } from './components/ChartCanvas';
import { AuthModal } from './components/AuthModal';
import { LogMatchModal } from './components/LogMatchModal';
import { LogStatsToMatchModal } from './components/LogStatsToMatchModal';
import { ProjectKitView } from './components/ProjectKitView';

type TabKey = 'overview' | 'batting' | 'bowling' | 'matches' | 'ai' | 'kit';

const STADIUM_HERO_IMG = '/src/assets/images/cricket_stadium_night_1797396049642.jpg';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [data, setData] = useState<AppStatePayload>({
    players: [],
    matches: [],
    battingStats: [],
    bowlingStats: [],
    aiPredictions: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number>(1);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [logMatchOpen, setLogMatchOpen] = useState(false);
  const [logStatsOpen, setLogStatsOpen] = useState(false);
  const [logStatsMatchId, setLogStatsMatchId] = useState<number | undefined>(undefined);

  // Match filters
  const [formatFilter, setFormatFilter] = useState<'ALL' | MatchFormat>('ALL');
  const [matchSearch, setMatchSearch] = useState('');

  // AI prediction request state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok || !(await isJsonResponse(res))) {
        throw new Error('Backend API unavailable');
      }
      const payload = (await res.json()) as AppStatePayload;
      saveLocalState(payload);
      setData(payload);
      setSelectedPlayerId((prev) => {
        if (payload.players.some((p) => p.id === prev)) return prev;
        return payload.players[0]?.id ?? 1;
      });
    } catch {
      const localPayload = loadLocalState();
      setData(localPayload);
      setSelectedPlayerId((prev) => {
        if (localPayload.players.some((p) => p.id === prev)) return prev;
        return localPayload.players[0]?.id ?? 1;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const selectedPlayer = useMemo(
    () => data.players.find((p) => p.id === selectedPlayerId) ?? data.players[0] ?? null,
    [data.players, selectedPlayerId]
  );

  const aggregated = useMemo(() => {
    if (!selectedPlayer) return null;
    return aggregatePlayerStats(
      selectedPlayer.id,
      data.matches,
      data.battingStats,
      data.bowlingStats,
      selectedPlayer
    );
  }, [selectedPlayer, data.matches, data.battingStats, data.bowlingStats]);

  const liveML = useMemo(() => {
    if (!selectedPlayer) return null;
    return runMLPerformancePredictor(
      selectedPlayer.id,
      data.matches,
      data.battingStats,
      data.bowlingStats
    );
  }, [selectedPlayer, data.matches, data.battingStats, data.bowlingStats]);

  const latestAIPrediction: AIPrediction | null = useMemo(() => {
    if (!selectedPlayer) return null;
    const matchesForPlayer = data.aiPredictions.filter(
      (p) => p.playerId === selectedPlayer.id
    );
    return matchesForPlayer.length > 0
      ? matchesForPlayer[matchesForPlayer.length - 1]
      : null;
  }, [selectedPlayer, data.aiPredictions]);

  const matchLookup = useMemo(() => {
    const map = new Map<number, (typeof data.matches)[number]>();
    data.matches.forEach((m) => map.set(m.id, m));
    return map;
  }, [data.matches]);

  const playerBattingHistory = useMemo(() => {
    if (!selectedPlayer) return [];
    return data.battingStats
      .filter((b) => b.playerId === selectedPlayer.id)
      .map((b) => ({
        ...b,
        match: matchLookup.get(b.matchId),
        strikeRate: calculateBattingStrikeRate(b.runs, b.ballsFaced),
      }))
      .sort((a, b) =>
        (a.match?.matchDate ?? '').localeCompare(b.match?.matchDate ?? '')
      );
  }, [selectedPlayer, data.battingStats, matchLookup]);

  const playerBowlingHistory = useMemo(() => {
    if (!selectedPlayer) return [];
    return data.bowlingStats
      .filter((b) => b.playerId === selectedPlayer.id)
      .map((b) => ({
        ...b,
        match: matchLookup.get(b.matchId),
        economyRate: calculateEconomyRate(b.runsConceded, b.overs),
        bowlingAverage: calculateBowlingAverage(b.runsConceded, b.wickets),
        bowlingStrikeRate: calculateBowlingStrikeRate(b.overs, b.wickets),
      }))
      .sort((a, b) =>
        (a.match?.matchDate ?? '').localeCompare(b.match?.matchDate ?? '')
      );
  }, [selectedPlayer, data.bowlingStats, matchLookup]);

  const filteredMatches = useMemo(() => {
    const query = matchSearch.trim().toLowerCase();
    return [...data.matches]
      .sort((a, b) => b.matchDate.localeCompare(a.matchDate))
      .filter((m) => {
        const formatOk = formatFilter === 'ALL' || m.format === formatFilter;
        const textOk =
          !query ||
          m.opponent.toLowerCase().includes(query) ||
          m.venue.toLowerCase().includes(query) ||
          m.result.toLowerCase().includes(query);
        return formatOk && textOk;
      });
  }, [data.matches, formatFilter, matchSearch]);

  // Chart.js Config 1: Batting Runs & Strike Rate
  const battingChartConfig: ChartConfiguration<'bar' | 'line'> = useMemo(() => {
    const labels = playerBattingHistory.map((item) =>
      item.match ? item.match.opponent.split(' ')[0] : `M${item.matchId}`
    );
    const runs = playerBattingHistory.map((item) => item.runs);
    const strikeRates = playerBattingHistory.map((item) => item.strikeRate);

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: 'Runs Scored',
            data: runs,
            backgroundColor: 'rgba(16, 185, 129, 0.72)',
            borderColor: '#10B981',
            borderWidth: 1,
            borderRadius: 6,
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: 'Strike Rate',
            data: strikeRates,
            borderColor: '#38BDF8',
            backgroundColor: 'rgba(56, 189, 248, 0.15)',
            borderWidth: 2,
            tension: 0.35,
            pointRadius: 3.5,
            pointBackgroundColor: '#38BDF8',
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: { color: '#CBD5E1', boxWidth: 12, font: { size: 11 } },
          },
        },
        scales: {
          x: {
            ticks: { color: '#94A3B8', font: { size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
          y: {
            position: 'left',
            beginAtZero: true,
            ticks: { color: '#94A3B8', font: { size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
            title: { display: true, text: 'Runs', color: '#64748B', font: { size: 11 } },
          },
          y1: {
            position: 'right',
            beginAtZero: true,
            ticks: { color: '#38BDF8', font: { size: 11 } },
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Strike Rate', color: '#38BDF8', font: { size: 11 } },
          },
        },
      },
    };
  }, [playerBattingHistory]);

  // Chart.js Config 2: Bowling Economy & Wickets
  const bowlingChartConfig: ChartConfiguration<'bar' | 'line'> = useMemo(() => {
    const labels = playerBowlingHistory.map((item) =>
      item.match ? item.match.opponent.split(' ')[0] : `M${item.matchId}`
    );
    const economies = playerBowlingHistory.map((item) => item.economyRate);
    const wickets = playerBowlingHistory.map((item) => item.wickets);

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: 'Wickets',
            data: wickets,
            backgroundColor: 'rgba(16, 185, 129, 0.72)',
            borderColor: '#10B981',
            borderWidth: 1,
            borderRadius: 6,
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: 'Economy Rate',
            data: economies,
            borderColor: '#F59E0B',
            backgroundColor: 'rgba(245, 158, 11, 0.15)',
            borderWidth: 2,
            tension: 0.35,
            pointRadius: 3.5,
            pointBackgroundColor: '#F59E0B',
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: { color: '#CBD5E1', boxWidth: 12, font: { size: 11 } },
          },
        },
        scales: {
          x: {
            ticks: { color: '#94A3B8', font: { size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
          y: {
            position: 'left',
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#94A3B8', font: { size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
            title: { display: true, text: 'Wickets', color: '#64748B', font: { size: 11 } },
          },
          y1: {
            position: 'right',
            beginAtZero: true,
            ticks: { color: '#F59E0B', font: { size: 11 } },
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Economy', color: '#F59E0B', font: { size: 11 } },
          },
        },
      },
    };
  }, [playerBowlingHistory]);

  // Chart.js Config 3: Boundary 4s & 6s Breakdown
  const boundaryChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    const labels = playerBattingHistory.map((item) =>
      item.match ? item.match.opponent.split(' ')[0] : `M${item.matchId}`
    );
    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Fours (4s)',
            data: playerBattingHistory.map((b) => b.fours),
            backgroundColor: 'rgba(56, 189, 248, 0.75)',
            borderRadius: 4,
          },
          {
            label: 'Sixes (6s)',
            data: playerBattingHistory.map((b) => b.sixes),
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#CBD5E1', boxWidth: 12, font: { size: 11 } },
          },
        },
        scales: {
          x: {
            ticks: { color: '#94A3B8', font: { size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 2, color: '#94A3B8', font: { size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' },
          },
        },
      },
    };
  }, [playerBattingHistory]);

  const handleRunAIAnalysis = async () => {
    if (!selectedPlayer) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch(`/api/ai/predict/${selectedPlayer.id}`, {
        method: 'POST',
      });
      if (!(await isJsonResponse(res))) {
        const localPred = localGenerateMLPrediction(selectedPlayer.id);
        if (localPred) {
          await fetchState();
          setActionNotice(
            `Generated ML regression & tactical report for ${selectedPlayer.name}.`
          );
          setTimeout(() => setActionNotice(''), 3500);
        }
        return;
      }
      const payload = (await res.json()) as {
        prediction?: AIPrediction;
        error?: string;
      };
      if (!res.ok) {
        setAiError(payload.error || 'Could not generate Gemini AI report.');
        return;
      }
      await fetchState();
      setActionNotice(`Updated AI prediction & coaching report for ${selectedPlayer.name}.`);
      setTimeout(() => setActionNotice(''), 3500);
    } catch {
      const localPred = localGenerateMLPrediction(selectedPlayer.id);
      if (localPred) {
        await fetchState();
        setActionNotice(`Generated ML regression & tactical report for ${selectedPlayer.name}.`);
        setTimeout(() => setActionNotice(''), 3500);
      } else {
        setAiError('Unable to run performance analysis.');
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleDeleteMatch = async (matchId: number) => {
    if (currentUser?.role !== 'admin') {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`/api/matches/${matchId}`, { method: 'DELETE' });
      if (!res.ok || !(await isJsonResponse(res))) {
        localDeleteMatch(matchId);
      }
      await fetchState();
      setActionNotice('Match record removed.');
      setTimeout(() => setActionNotice(''), 3000);
    } catch {
      localDeleteMatch(matchId);
      await fetchState();
      setActionNotice('Match record removed.');
      setTimeout(() => setActionNotice(''), 3000);
    }
  };

  const handleResetSampleData = async () => {
    try {
      const res = await fetch('/api/admin/reset-sample', { method: 'POST' });
      if (!res.ok || !(await isJsonResponse(res))) {
        resetLocalState();
      }
      await fetchState();
      setActionNotice('Sample cricket records restored.');
      setTimeout(() => setActionNotice(''), 3000);
    } catch {
      resetLocalState();
      await fetchState();
      setActionNotice('Sample cricket records restored.');
      setTimeout(() => setActionNotice(''), 3000);
    }
  };

  const navItems: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
    { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'batting', label: 'Batting Analysis', icon: TrendingUp },
    { key: 'bowling', label: 'Bowling Analysis', icon: Target },
    { key: 'matches', label: 'Match Center', icon: Calendar },
    { key: 'ai', label: 'AI Coach & ML', icon: BrainCircuit },
    { key: 'kit', label: 'BCA Project Kit', icon: Code2 },
  ];

  const activeNavLabel = navItems.find((n) => n.key === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-[#08101E] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800/80 bg-[#0B1528]">
        <div className="flex h-16 items-center border-b border-slate-800/80 px-6">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            CricketPulse AI
          </span>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Primary Sidebar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-600/15 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-3">
          {currentUser ? (
            <div className="space-y-2">
              <div className="text-xs text-slate-400">
                <p className="font-medium text-slate-200 truncate">{currentUser.fullName}</p>
                <p className="mt-0.5 capitalize">
                  {currentUser.role} · @{currentUser.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentUser(null)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setAuthInitialMode('login');
                  setAuthModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <LogIn className="h-3.5 w-3.5" />
                Admin / Player Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthInitialMode('register');
                  setAuthModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register Player
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-[#0B1528] border-r border-slate-800">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <span className="font-display text-lg font-bold text-white">CricketPulse AI</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-emerald-600/15 text-emerald-400'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-800 p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setAuthInitialMode('login');
                  setAuthModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
              >
                <LogIn className="h-3.5 w-3.5" />
                {currentUser ? `Signed in: ${currentUser.username}` : 'Login / Register'}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Bar Contract: Breadcrumb on Left, Player Switcher + 1 Primary Action on Right */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#08101E]/95 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-medium text-white truncate">{activeNavLabel}</span>
              {selectedPlayer && activeTab !== 'kit' && (
                <>
                  <span className="text-slate-600" aria-hidden="true">/</span>
                  <span className="text-slate-400 truncate hidden sm:inline">
                    {selectedPlayer.name} · #{selectedPlayer.jerseyNumber} {selectedPlayer.playerRole}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'kit' && data.players.length > 0 && (
              <select
                aria-label="Select active player"
                value={selectedPlayerId}
                onChange={(e) => setSelectedPlayerId(Number(e.target.value))}
                className="max-w-[170px] sm:max-w-xs rounded-lg border border-slate-700 bg-[#0F1A2E] px-3 py-2 text-xs font-medium text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {data.players.map((player) => (
                  <option key={player.id} value={player.id}>
                    #{player.jerseyNumber} {player.name} ({player.playerRole})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setLogMatchOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Match
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-8">
          {actionNotice && (
            <div className="mb-5 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
              <span>{actionNotice}</span>
              <button
                type="button"
                onClick={() => setActionNotice('')}
                className="text-emerald-300 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-36 animate-pulse rounded-xl border border-slate-800 bg-[#0F1A2E]" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-28 animate-pulse rounded-xl border border-slate-800 bg-[#0F1A2E]"
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW DASHBOARD */}
              {activeTab === 'overview' && selectedPlayer && aggregated && liveML && (
                <div className="space-y-6">
                  {/* Player Spotlight Banner */}
                  <section className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#0F1A2E]">
                    <img
                      src={STADIUM_HERO_IMG}
                      alt="Floodlit cricket stadium pitch"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover opacity-30"
                    />
                    <div className="relative z-10 bg-gradient-to-r from-[#08101E] via-[#08101E]/90 to-[#08101E]/70 p-6 sm:p-7">
                      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4">
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                            <img
                              src={selectedPlayer.avatarUrl}
                              alt={selectedPlayer.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          </div>
                          <div>
                            <h1 className="text-2xl font-bold tracking-tight text-white">
                              {selectedPlayer.name}
                            </h1>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                              <span>Jersey #{selectedPlayer.jerseyNumber}</span>
                              <span aria-hidden="true">·</span>
                              <span>{selectedPlayer.playerRole}</span>
                              <span aria-hidden="true">·</span>
                              <span>{selectedPlayer.battingStyle}</span>
                              <span aria-hidden="true">·</span>
                              <span>{selectedPlayer.bowlingStyle}</span>
                              <span aria-hidden="true">·</span>
                              <span>{selectedPlayer.team}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setActiveTab('ai')}
                            className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-600/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-600/25 whitespace-nowrap"
                          >
                            <BrainCircuit className="h-4 w-4" />
                            View AI Forecast
                          </button>
                          <button
                            type="button"
                            onClick={handleResetSampleData}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#08101E]/80 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Reset Sample Data
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* 4 KPI Stat Cards */}
                  <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Total Runs Scored</span>
                        <Award className="h-4 w-4 text-emerald-400" />
                      </div>
                      <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                        {aggregated.totalRuns.toLocaleString()}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                        Avg {aggregated.battingAverage.toFixed(2)} · HS {aggregated.highScore} ·{' '}
                        {aggregated.hundreds}×100s · {aggregated.fifties}×50s
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Batting Strike Rate</span>
                        <Flame className="h-4 w-4 text-sky-400" />
                      </div>
                      <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                        {aggregated.battingStrikeRate.toFixed(2)}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                        {aggregated.inningsBatted} Inns · {aggregated.totalFours} Fours ·{' '}
                        {aggregated.totalSixes} Sixes
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Wickets &amp; Bowl Avg</span>
                        <Target className="h-4 w-4 text-emerald-400" />
                      </div>
                      <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                        {aggregated.totalWickets.toLocaleString()}{' '}
                        <span className="text-sm font-normal text-slate-400">
                          (Avg {aggregated.totalWickets > 0 ? aggregated.bowlingAverage.toFixed(2) : '—'})
                        </span>
                      </p>
                      <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                        Best {aggregated.bestBowling} · {aggregated.fiveWicketHauls}×5W Hauls · Bowl SR{' '}
                        {aggregated.totalWickets > 0 ? aggregated.bowlingStrikeRate.toFixed(1) : '—'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Bowling Economy Rate</span>
                        <Activity className="h-4 w-4 text-amber-400" />
                      </div>
                      <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                        {aggregated.totalOversDecimal > 0
                          ? aggregated.economyRate.toFixed(2)
                          : '—'}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                        {aggregated.totalOversDisplay} Overs · {aggregated.totalRunsConceded} Runs ·{' '}
                        {aggregated.totalMaidens} Maidens
                      </p>
                    </div>
                  </section>

                  {/* Charts Grid */}
                  <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h2 className="text-sm font-semibold text-white">
                            Batting Runs &amp; Strike Rate Trend
                          </h2>
                          <p className="text-xs text-slate-400">
                            Historical match output across {playerBattingHistory.length} innings
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('batting')}
                          className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                        >
                          Full Breakdown
                        </button>
                      </div>
                      {playerBattingHistory.length > 0 ? (
                        <ChartCanvas
                          config={battingChartConfig}
                          height={250}
                          ariaLabel="Batting runs and strike rate chart"
                        />
                      ) : (
                        <div className="flex h-[250px] items-center justify-center text-xs text-slate-400">
                          No batting innings logged for {selectedPlayer.name} yet.
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h2 className="text-sm font-semibold text-white">
                            Bowling Wickets &amp; Economy Rate Trend
                          </h2>
                          <p className="text-xs text-slate-400">
                            Spell economy &amp; strike impact across {playerBowlingHistory.length}{' '}
                            spells
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('bowling')}
                          className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                        >
                          Full Breakdown
                        </button>
                      </div>
                      {playerBowlingHistory.length > 0 ? (
                        <ChartCanvas
                          config={bowlingChartConfig}
                          height={250}
                          ariaLabel="Bowling wickets and economy chart"
                        />
                      ) : (
                        <div className="flex h-[250px] items-center justify-center text-xs text-slate-400">
                          No bowling spells logged for {selectedPlayer.name} yet.
                        </div>
                      )}
                    </div>
                  </section>

                  {/* ML Forecast Strip + Recent Matches */}
                  <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5 lg:col-span-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-white">
                          AI &amp; ML Next-Match Forecast
                        </h2>
                        <span className="text-xs font-medium text-emerald-400">
                          Trend: {liveML.formTrend}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-slate-800 bg-[#08101E] p-3">
                          <span className="text-slate-400">Projected Runs</span>
                          <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                            {liveML.predictedRuns}
                          </p>
                          <span className="text-slate-500 tabular-nums">
                            SR {liveML.predictedStrikeRate} · {liveML.battingConfidence}% conf.
                          </span>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-[#08101E] p-3">
                          <span className="text-slate-400">Projected Bowling</span>
                          <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                            {liveML.predictedWickets} wkts
                          </p>
                          <span className="text-slate-500 tabular-nums">
                            Econ {liveML.predictedEconomy > 0 ? liveML.predictedEconomy : '—'} ·{' '}
                            {liveML.bowlingConfidence}% conf.
                          </span>
                        </div>
                      </div>

                      {latestAIPrediction ? (
                        <div className="space-y-2 border-t border-slate-800 pt-3">
                          <p className="text-xs leading-relaxed text-slate-300">
                            {latestAIPrediction.tacticalSummary}
                          </p>
                          <ul className="space-y-1 text-xs text-slate-400">
                            {latestAIPrediction.bowlingSuggestions.slice(0, 2).map((s, idx) => (
                              <li key={idx}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">
                          Run the AI Coach analyzer to generate tailored strengths, weaknesses, and
                          bowling drills for {selectedPlayer.name}.
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => setActiveTab('ai')}
                        className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        Open AI Coach &amp; Recommendations
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5 lg:col-span-7">
                      <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-white">Recent Match History</h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('matches')}
                          className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
                        >
                          Manage All Matches
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-slate-400">
                              <th className="py-2.5 pr-3 font-medium">Date</th>
                              <th className="py-2.5 pr-3 font-medium">Opponent</th>
                              <th className="py-2.5 pr-3 font-medium">Format</th>
                              <th className="py-2.5 pr-3 font-medium text-right">Runs (Balls)</th>
                              <th className="py-2.5 font-medium text-right">Bowling</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70">
                            {data.matches
                              .slice()
                              .sort((a, b) => b.matchDate.localeCompare(a.matchDate))
                              .slice(0, 5)
                              .map((m) => {
                                const bat = data.battingStats.find(
                                  (b) => b.matchId === m.id && b.playerId === selectedPlayer.id
                                );
                                const bowl = data.bowlingStats.find(
                                  (b) => b.matchId === m.id && b.playerId === selectedPlayer.id
                                );
                                return (
                                  <tr key={m.id} className="hover:bg-slate-800/30">
                                    <td className="py-2.5 pr-3 font-mono text-slate-300 tabular-nums whitespace-nowrap">
                                      {m.matchDate}
                                    </td>
                                    <td className="py-2.5 pr-3 text-white">{m.opponent}</td>
                                    <td className="py-2.5 pr-3 text-slate-400">{m.format}</td>
                                    <td className="py-2.5 pr-3 text-right font-mono text-slate-200 tabular-nums whitespace-nowrap">
                                      {bat
                                        ? `${bat.runs}${bat.notOut ? '*' : ''} (${bat.ballsFaced})`
                                        : '—'}
                                    </td>
                                    <td className="py-2.5 text-right font-mono text-emerald-400 tabular-nums whitespace-nowrap">
                                      {bowl
                                        ? `${bowl.wickets}/${bowl.runsConceded} (${bowl.overs} ov)`
                                        : '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 2: BATTING PERFORMANCE ANALYSIS */}
              {activeTab === 'batting' && selectedPlayer && aggregated && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <h1 className="text-xl font-semibold text-white">
                        Batting Performance Analysis · {selectedPlayer.name}
                      </h1>
                      <p className="mt-1 text-xs text-slate-400">
                        Strike Rate Formula: (Runs Scored ÷ Balls Faced) × 100 · Batting Average:
                        Total Runs ÷ Dismissals
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLogStatsMatchId(data.matches[0]?.id);
                        setLogStatsOpen(true);
                      }}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Log Batting Innings
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      { label: 'Innings', value: aggregated.inningsBatted },
                      { label: 'Total Runs', value: aggregated.totalRuns.toLocaleString() },
                      { label: 'Batting Average', value: aggregated.battingAverage.toFixed(2) },
                      { label: 'Strike Rate', value: aggregated.battingStrikeRate.toFixed(2) },
                      {
                        label: 'Centuries (100s)',
                        value: `${aggregated.hundreds} (${aggregated.fifties}×50s)`,
                      },
                      { label: 'High Score', value: aggregated.highScore },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-4"
                      >
                        <p className="text-xs text-slate-400">{stat.label}</p>
                        <p className="mt-1.5 font-mono text-xl font-semibold text-white tabular-nums">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <h2 className="mb-3 text-sm font-semibold text-white">
                        Runs &amp; Strike Rate Progression
                      </h2>
                      <ChartCanvas
                        config={battingChartConfig}
                        height={240}
                        ariaLabel="Batting runs and strike rate progression"
                      />
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <h2 className="mb-3 text-sm font-semibold text-white">
                        Boundary Distribution (4s vs 6s)
                      </h2>
                      <ChartCanvas
                        config={boundaryChartConfig}
                        height={240}
                        ariaLabel="Fours and sixes boundary breakdown chart"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                    <h2 className="mb-4 text-sm font-semibold text-white">
                      Innings-by-Innings Batting Ledger
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2.5 pr-4 font-medium">Date</th>
                            <th className="py-2.5 pr-4 font-medium">Opponent</th>
                            <th className="py-2.5 pr-4 font-medium">Format</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Runs</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Balls</th>
                            <th className="py-2.5 pr-4 font-medium text-right">4s</th>
                            <th className="py-2.5 pr-4 font-medium text-right">6s</th>
                            <th className="py-2.5 font-medium text-right">Strike Rate</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {playerBattingHistory.map((b) => (
                            <tr key={b.id} className="hover:bg-slate-800/30">
                              <td className="py-2.5 pr-4 font-mono text-slate-300 tabular-nums">
                                {b.match?.matchDate ?? '—'}
                              </td>
                              <td className="py-2.5 pr-4 text-white">{b.match?.opponent ?? '—'}</td>
                              <td className="py-2.5 pr-4 text-slate-400">
                                {b.match?.format ?? '—'}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-mono font-semibold text-white tabular-nums">
                                {b.runs}
                                {b.notOut ? '*' : ''}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-mono text-slate-300 tabular-nums">
                                {b.ballsFaced}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-mono text-slate-300 tabular-nums">
                                {b.fours}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-mono text-slate-300 tabular-nums">
                                {b.sixes}
                              </td>
                              <td className="py-2.5 text-right font-mono text-emerald-400 tabular-nums">
                                {b.strikeRate.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                          {playerBattingHistory.length === 0 && (
                            <tr>
                              <td colSpan={8} className="py-6 text-center text-slate-400">
                                No batting records found for {selectedPlayer.name}.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: BOWLING PERFORMANCE ANALYSIS */}
              {activeTab === 'bowling' && selectedPlayer && aggregated && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <h1 className="text-xl font-semibold text-white">
                        Bowling Performance Analysis · {selectedPlayer.name}
                      </h1>
                      <p className="mt-1 text-xs text-slate-400">
                        Economy = Runs Conceded ÷ Decimal Overs · Bowling Avg = Runs ÷ Wickets ·
                        Bowling SR = Balls ÷ Wickets
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLogStatsMatchId(data.matches[0]?.id);
                        setLogStatsOpen(true);
                      }}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      Log Bowling Spell
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {[
                      { label: 'Overs Bowled', value: aggregated.totalOversDisplay },
                      { label: 'Total Wickets', value: aggregated.totalWickets.toLocaleString() },
                      { label: '5-Wicket Hauls', value: aggregated.fiveWicketHauls },
                      {
                        label: 'Economy Rate',
                        value:
                          aggregated.totalOversDecimal > 0
                            ? aggregated.economyRate.toFixed(2)
                            : '—',
                      },
                      {
                        label: 'Bowling Average',
                        value:
                          aggregated.totalWickets > 0
                            ? aggregated.bowlingAverage.toFixed(2)
                            : '—',
                      },
                      { label: 'Best Figures', value: aggregated.bestBowling },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-4"
                      >
                        <p className="text-xs text-slate-400">{stat.label}</p>
                        <p className="mt-1.5 font-mono text-xl font-semibold text-white tabular-nums">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                    <h2 className="mb-3 text-sm font-semibold text-white">
                      Wickets &amp; Economy Rate Across Spells
                    </h2>
                    {playerBowlingHistory.length > 0 ? (
                      <ChartCanvas
                        config={bowlingChartConfig}
                        height={260}
                        ariaLabel="Bowling wickets and economy rate across matches"
                      />
                    ) : (
                      <div className="flex h-[220px] items-center justify-center text-xs text-slate-400">
                        No bowling spells recorded for {selectedPlayer.name}.
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                    <h2 className="mb-4 text-sm font-semibold text-white">
                      Match-by-Match Bowling Spell Ledger
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2.5 pr-4 font-medium">Date</th>
                            <th className="py-2.5 pr-4 font-medium">Opponent</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Overs</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Maidens</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Runs</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Wickets</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Economy</th>
                            <th className="py-2.5 pr-4 font-medium text-right">Bowl Avg</th>
                            <th className="py-2.5 font-medium text-right">Control Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {playerBowlingHistory.map((bw) => {
                            const statusLabel =
                              bw.economyRate <= 6.2
                                ? 'Economical'
                                : bw.economyRate <= 8.0
                                  ? 'Balanced'
                                  : 'Expensive';
                            const statusColor =
                              bw.economyRate <= 6.2
                                ? 'text-emerald-400'
                                : bw.economyRate <= 8.0
                                  ? 'text-amber-400'
                                  : 'text-red-400';

                            return (
                              <tr key={bw.id} className="hover:bg-slate-800/30">
                                <td className="py-2.5 pr-4 font-mono text-slate-300 tabular-nums">
                                  {bw.match?.matchDate ?? '—'}
                                </td>
                                <td className="py-2.5 pr-4 text-white">
                                  {bw.match?.opponent ?? '—'}
                                </td>
                                <td className="py-2.5 pr-4 text-right font-mono text-slate-200 tabular-nums">
                                  {bw.overs.toFixed(1)}
                                </td>
                                <td className="py-2.5 pr-4 text-right font-mono text-slate-300 tabular-nums">
                                  {bw.maidens}
                                </td>
                                <td className="py-2.5 pr-4 text-right font-mono text-slate-300 tabular-nums">
                                  {bw.runsConceded}
                                </td>
                                <td className="py-2.5 pr-4 text-right font-mono font-semibold text-white tabular-nums">
                                  {bw.wickets}
                                </td>
                                <td className="py-2.5 pr-4 text-right font-mono text-slate-200 tabular-nums">
                                  {bw.economyRate.toFixed(2)}
                                </td>
                                <td className="py-2.5 pr-4 text-right font-mono text-slate-300 tabular-nums">
                                  {bw.wickets > 0 ? bw.bowlingAverage.toFixed(2) : '—'}
                                </td>
                                <td className={`py-2.5 text-right font-medium ${statusColor}`}>
                                  {statusLabel}
                                </td>
                              </tr>
                            );
                          })}
                          {playerBowlingHistory.length === 0 && (
                            <tr>
                              <td colSpan={9} className="py-6 text-center text-slate-400">
                                No bowling spells found for {selectedPlayer.name}.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: MATCH CENTER */}
              {activeTab === 'matches' && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h1 className="text-xl font-semibold text-white">Match Details Management</h1>
                      <p className="mt-1 text-xs text-slate-400">
                        Manage fixtures, inspect team scorecards, and log batting or bowling entries.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={matchSearch}
                          onChange={(e) => setMatchSearch(e.target.value)}
                          placeholder="Search opponent or venue"
                          className="rounded-lg border border-slate-700 bg-[#0F1A2E] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0F1A2E] p-1">
                        {(['ALL', 'T20', 'ODI', 'Test'] as const).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setFormatFilter(fmt)}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              formatFilter === fmt
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {fmt === 'ALL' ? 'All Formats' : fmt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-2.5 pr-4 font-medium">Date</th>
                            <th className="py-2.5 pr-4 font-medium">Opponent</th>
                            <th className="py-2.5 pr-4 font-medium">Venue</th>
                            <th className="py-2.5 pr-4 font-medium">Format</th>
                            <th className="py-2.5 pr-4 font-medium">Team / Opp Score</th>
                            <th className="py-2.5 pr-4 font-medium">Result</th>
                            <th className="py-2.5 font-medium text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {filteredMatches.map((m) => (
                            <tr key={m.id} className="hover:bg-slate-800/30">
                              <td className="py-3 pr-4 font-mono text-slate-300 tabular-nums whitespace-nowrap">
                                {m.matchDate}
                              </td>
                              <td className="py-3 pr-4 font-medium text-white">{m.opponent}</td>
                              <td className="py-3 pr-4 text-slate-400">{m.venue}</td>
                              <td className="py-3 pr-4 text-slate-300">{m.format}</td>
                              <td className="py-3 pr-4 font-mono text-slate-200 tabular-nums whitespace-nowrap">
                                {m.teamScore} vs {m.opponentScore}
                              </td>
                              <td className="py-3 pr-4 text-emerald-400">{m.result}</td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLogStatsMatchId(m.id);
                                      setLogStatsOpen(true);
                                    }}
                                    className="rounded-md border border-slate-700 bg-[#08101E] px-2.5 py-1 text-xs text-slate-200 hover:border-emerald-500/50 hover:text-white"
                                  >
                                    Add Stats
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMatch(m.id)}
                                    title={
                                      currentUser?.role === 'admin'
                                        ? 'Delete match'
                                        : 'Admin login required to delete'
                                    }
                                    className="rounded-md border border-slate-800 p-1.5 text-slate-400 hover:border-red-500/40 hover:text-red-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredMatches.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-slate-400">
                                No matches matched your filter criteria.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: AI COACH & ML PREDICTOR */}
              {activeTab === 'ai' && selectedPlayer && aggregated && liveML && (
                <div className="space-y-6">
                  <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h1 className="text-xl font-semibold text-white">
                        AI Performance Predictor &amp; Coaching Lab · {selectedPlayer.name}
                      </h1>
                      <p className="mt-1 text-xs text-slate-400">
                        Combines Ordinary Least Squares (OLS) Linear Regression on historical
                        matches with AI tactical coaching insights.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRunAIAnalysis}
                      disabled={aiLoading}
                      className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60 whitespace-nowrap"
                    >
                      <BrainCircuit className="h-4 w-4" />
                      {aiLoading ? 'Analyzing Match History...' : 'Generate Fresh AI Report'}
                    </button>
                  </div>

                  {aiError && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                      <p className="font-semibold">AI Coaching Service Notice</p>
                      <p className="mt-1">{aiError}</p>
                    </div>
                  )}

                  {/* Mathematical ML Regression Forecast */}
                  <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <span className="text-xs text-slate-400">ML Predicted Runs</span>
                      <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                        {liveML.predictedRuns}
                      </p>
                      <p className="mt-1 text-xs text-slate-400 tabular-nums">
                        Slope {liveML.battingSlope >= 0 ? `+${liveML.battingSlope}` : liveML.battingSlope}
                        /match · {liveML.battingConfidence}% confidence
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <span className="text-xs text-slate-400">Predicted Strike Rate</span>
                      <p className="mt-2 font-mono text-2xl font-semibold text-sky-400 tabular-nums">
                        {liveML.predictedStrikeRate}
                      </p>
                      <p className="mt-1 text-xs text-slate-400 tabular-nums">
                        Career SR {aggregated.battingStrikeRate.toFixed(1)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <span className="text-xs text-slate-400">ML Predicted Wickets</span>
                      <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                        {liveML.predictedWickets}
                      </p>
                      <p className="mt-1 text-xs text-slate-400 tabular-nums">
                        Form Trend: {liveML.formTrend}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-5">
                      <span className="text-xs text-slate-400">Predicted Economy Rate</span>
                      <p className="mt-2 font-mono text-2xl font-semibold text-amber-400 tabular-nums">
                        {liveML.predictedEconomy > 0 ? liveML.predictedEconomy.toFixed(2) : '—'}
                      </p>
                      <p className="mt-1 text-xs text-slate-400 tabular-nums">
                        Econ slope{' '}
                        {liveML.bowlingEconomySlope >= 0
                          ? `+${liveML.bowlingEconomySlope}`
                          : liveML.bowlingEconomySlope}
                        /match
                      </p>
                    </div>
                  </section>

                  {/* Structured Strengths, Weaknesses & Bowling/Batting Drills */}
                  {latestAIPrediction ? (
                    <section className="space-y-6">
                      <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-sm font-semibold text-white">
                            Tactical Match Readiness Summary
                          </h2>
                          <span className="text-xs text-slate-400">
                            Updated {new Date(latestAIPrediction.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-200">
                          {latestAIPrediction.tacticalSummary}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-6 space-y-3">
                          <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                            <BarChart3 className="h-4 w-4" />
                            Identified Strengths
                          </h3>
                          <ul className="space-y-2.5 text-sm text-slate-200">
                            {latestAIPrediction.strengths.map((item, idx) => (
                              <li key={idx} className="leading-relaxed">
                                • {item}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-6 space-y-3">
                          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-400">
                            <Shield className="h-4 w-4" />
                            Key Weaknesses &amp; Risk Areas
                          </h3>
                          <ul className="space-y-2.5 text-sm text-slate-200">
                            {latestAIPrediction.weaknesses.map((item, idx) => (
                              <li key={idx} className="leading-relaxed">
                                • {item}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-6 space-y-3">
                          <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                            <Target className="h-4 w-4" />
                            Bowling Improvement Suggestions
                          </h3>
                          <ul className="space-y-2.5 text-sm text-slate-200">
                            {latestAIPrediction.bowlingSuggestions.map((item, idx) => (
                              <li key={idx} className="leading-relaxed">
                                • {item}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-6 space-y-3">
                          <h3 className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                            <TrendingUp className="h-4 w-4" />
                            Batting Strategy Recommendations
                          </h3>
                          <ul className="space-y-2.5 text-sm text-slate-200">
                            {latestAIPrediction.battingSuggestions.map((item, idx) => (
                              <li key={idx} className="leading-relaxed">
                                • {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </section>
                  ) : (
                    <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-8 text-center">
                      <p className="text-sm font-medium text-white">
                        No AI tactical report saved yet for {selectedPlayer.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Click &ldquo;Generate Fresh AI Report&rdquo; above to analyze their economy
                        rate, strike rate, runs, and wickets.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: BCA PROJECT KIT */}
              {activeTab === 'kit' && <ProjectKitView />}

              {/* Defensive Fallback if no player is available */}
              {activeTab !== 'kit' && activeTab !== 'matches' && (!selectedPlayer || !aggregated || !liveML) && (
                <div className="rounded-xl border border-slate-800 bg-[#0F1A2E] p-8 text-center">
                  <p className="text-base font-semibold text-white">
                    No player records loaded yet
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">
                    Restore the built-in 18-player cricket squad and sample match history to view
                    dashboards, charts, and AI predictions.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetSampleData}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Load Sample Squad
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(user, createdPlayer) => {
          setCurrentUser(user);
          if (createdPlayer) {
            void fetchState().then(() => setSelectedPlayerId(createdPlayer.id));
          } else if (user.playerId) {
            setSelectedPlayerId(user.playerId);
          }
          setActionNotice(`Signed in as ${user.fullName} (${user.role}).`);
          setTimeout(() => setActionNotice(''), 3500);
        }}
      />

      <LogMatchModal
        isOpen={logMatchOpen}
        players={data.players}
        defaultPlayerId={selectedPlayerId}
        onClose={() => setLogMatchOpen(false)}
        onCreated={async () => {
          await fetchState();
          setActionNotice('Match and scorecard saved successfully.');
          setTimeout(() => setActionNotice(''), 3500);
        }}
      />

      <LogStatsToMatchModal
        isOpen={logStatsOpen}
        matches={data.matches}
        players={data.players}
        defaultMatchId={logStatsMatchId}
        defaultPlayerId={selectedPlayerId}
        onClose={() => setLogStatsOpen(false)}
        onSaved={async () => {
          await fetchState();
          setActionNotice('Player statistics added to match.');
          setTimeout(() => setActionNotice(''), 3500);
        }}
      />
    </div>
  );
}
