import { useEffect, useState, type FormEvent } from 'react';
import { X, ClipboardList } from 'lucide-react';
import type { Match, Player } from '../types/cricket';
import {
  calculateBattingStrikeRate,
  calculateBowlingAverage,
  calculateEconomyRate,
} from '../utils/cricketMath';
import { isJsonResponse, localLogStats } from '../utils/localFallbackStore';

interface LogStatsToMatchModalProps {
  isOpen: boolean;
  matches: Match[];
  players: Player[];
  defaultMatchId?: number;
  defaultPlayerId: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function LogStatsToMatchModal({
  isOpen,
  matches,
  players,
  defaultMatchId,
  defaultPlayerId,
  onClose,
  onSaved,
}: LogStatsToMatchModalProps) {
  const [matchId, setMatchId] = useState<number>(defaultMatchId || matches[0]?.id || 1);
  const [playerId, setPlayerId] = useState<number>(defaultPlayerId);

  const [batted, setBatted] = useState(true);
  const [runs, setRuns] = useState(38);
  const [ballsFaced, setBallsFaced] = useState(28);
  const [fours, setFours] = useState(4);
  const [sixes, setSixes] = useState(1);
  const [notOut, setNotOut] = useState(false);

  const [bowled, setBowled] = useState(false);
  const [overs, setOvers] = useState(4.0);
  const [maidens, setMaidens] = useState(0);
  const [runsConceded, setRunsConceded] = useState(29);
  const [wickets, setWickets] = useState(1);
  const [wides, setWides] = useState(1);
  const [noBalls, setNoBalls] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMatchId(defaultMatchId || matches[0]?.id || 1);
      setPlayerId(defaultPlayerId);
      setError('');
    }
  }, [isOpen, defaultMatchId, defaultPlayerId, matches]);

  if (!isOpen) return null;

  const liveSR = calculateBattingStrikeRate(runs, ballsFaced);
  const liveEcon = calculateEconomyRate(runsConceded, overs);
  const liveAvg = calculateBowlingAverage(runsConceded, wickets);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!batted && !bowled) {
      setError('Select at least Batting or Bowling to record.');
      return;
    }
    setError('');
    setSubmitting(true);
    const payload = {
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
    };
    try {
      const res = await fetch('/api/stats/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!(await isJsonResponse(res))) {
        localLogStats(payload);
        await onSaved();
        onClose();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not record stats.');
        return;
      }
      await onSaved();
      onClose();
    } catch {
      localLogStats(payload);
      await onSaved();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-stats-title"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-800 bg-[#0F1A2E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-5 w-5 text-emerald-400" />
            <h2 id="log-stats-title" className="text-lg font-semibold text-white">
              Add Player Stats to Match
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Match</label>
              <select
                value={matchId}
                onChange={(e) => setMatchId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white"
              >
                {matches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.matchDate} · vs {m.opponent} ({m.format})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Player</label>
              <select
                value={playerId}
                onChange={(e) => setPlayerId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.jerseyNumber} {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-slate-800 bg-[#08101E]/70 p-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-white">
                <input
                  type="checkbox"
                  checked={batted}
                  onChange={(e) => setBatted(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                Include Batting
              </label>
              {batted && (
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  Strike Rate: {liveSR.toFixed(1)}
                </span>
              )}
            </div>
            {batted && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Runs</label>
                  <input
                    type="number"
                    min={0}
                    value={runs}
                    onChange={(e) => setRuns(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Balls</label>
                  <input
                    type="number"
                    min={0}
                    value={ballsFaced}
                    onChange={(e) => setBallsFaced(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">4s</label>
                  <input
                    type="number"
                    min={0}
                    value={fours}
                    onChange={(e) => setFours(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">6s</label>
                  <input
                    type="number"
                    min={0}
                    value={sixes}
                    onChange={(e) => setSixes(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div className="flex items-end pb-1.5">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={notOut}
                      onChange={(e) => setNotOut(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    Not Out
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-lg border border-slate-800 bg-[#08101E]/70 p-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-white">
                <input
                  type="checkbox"
                  checked={bowled}
                  onChange={(e) => setBowled(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                Include Bowling
              </label>
              {bowled && (
                <span className="font-mono text-xs text-emerald-400 tabular-nums">
                  Econ: {liveEcon.toFixed(2)} · Avg: {wickets > 0 ? liveAvg.toFixed(2) : '—'}
                </span>
              )}
            </div>
            {bowled && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Overs</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={overs}
                    onChange={(e) => setOvers(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Maidens</label>
                  <input
                    type="number"
                    min={0}
                    value={maidens}
                    onChange={(e) => setMaidens(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Runs</label>
                  <input
                    type="number"
                    min={0}
                    value={runsConceded}
                    onChange={(e) => setRunsConceded(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Wickets</label>
                  <input
                    type="number"
                    min={0}
                    value={wickets}
                    onChange={(e) => setWickets(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Wides</label>
                  <input
                    type="number"
                    min={0}
                    value={wides}
                    onChange={(e) => setWides(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">No Balls</label>
                  <input
                    type="number"
                    min={0}
                    value={noBalls}
                    onChange={(e) => setNoBalls(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Stats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
