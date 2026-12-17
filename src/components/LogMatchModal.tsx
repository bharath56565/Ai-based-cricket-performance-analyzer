import { useEffect, useState, type FormEvent } from 'react';
import { X, CalendarPlus } from 'lucide-react';
import type { MatchFormat, Player } from '../types/cricket';
import {
  calculateBattingStrikeRate,
  calculateBowlingAverage,
  calculateEconomyRate,
} from '../utils/cricketMath';
import { isJsonResponse, localCreateMatch } from '../utils/localFallbackStore';

interface LogMatchModalProps {
  isOpen: boolean;
  players: Player[];
  defaultPlayerId: number;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function LogMatchModal({
  isOpen,
  players,
  defaultPlayerId,
  onClose,
  onCreated,
}: LogMatchModalProps) {
  const [matchDate, setMatchDate] = useState(new Date().toISOString().slice(0, 10));
  const [opponent, setOpponent] = useState('');
  const [venue, setVenue] = useState('');
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [result, setResult] = useState('Won by 14 runs');
  const [teamScore, setTeamScore] = useState('178/6');
  const [opponentScore, setOpponentScore] = useState('164/8');

  const [playerId, setPlayerId] = useState<number>(defaultPlayerId);
  const [batted, setBatted] = useState(true);
  const [runs, setRuns] = useState(45);
  const [ballsFaced, setBallsFaced] = useState(31);
  const [fours, setFours] = useState(5);
  const [sixes, setSixes] = useState(2);
  const [notOut, setNotOut] = useState(false);

  const [bowled, setBowled] = useState(true);
  const [overs, setOvers] = useState(4.0);
  const [maidens, setMaidens] = useState(0);
  const [runsConceded, setRunsConceded] = useState(26);
  const [wickets, setWickets] = useState(2);
  const [wides, setWides] = useState(1);
  const [noBalls, setNoBalls] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPlayerId(defaultPlayerId);
      setError('');
    }
  }, [isOpen, defaultPlayerId]);

  if (!isOpen) return null;

  const liveStrikeRate = calculateBattingStrikeRate(runs, ballsFaced);
  const liveEconomy = calculateEconomyRate(runsConceded, overs);
  const liveBowlAvg = calculateBowlingAverage(runsConceded, wickets);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const payload = {
      matchDate,
      opponent,
      venue,
      format,
      result,
      teamScore,
      opponentScore,
      playerEntry: {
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
      },
    };
    try {
      const res = await fetch('/api/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!(await isJsonResponse(res))) {
        localCreateMatch(payload);
        await onCreated();
        onClose();
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save match.');
        return;
      }
      await onCreated();
      onClose();
    } catch {
      localCreateMatch(payload);
      await onCreated();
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
      aria-labelledby="log-match-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-800 bg-[#0F1A2E] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-[#0F1A2E] px-6 py-4">
          <div className="flex items-center gap-3">
            <CalendarPlus className="h-5 w-5 text-emerald-400" />
            <h2 id="log-match-title" className="text-lg font-semibold text-white">
              Log Match & Player Performance
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-200">Match Details</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Match Date</label>
                <input
                  type="date"
                  required
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Opponent Team</label>
                <input
                  type="text"
                  required
                  value={opponent}
                  onChange={(e) => setOpponent(e.target.value)}
                  placeholder="Lucknow Challengers"
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as MatchFormat)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="T20">T20</option>
                  <option value="ODI">ODI</option>
                  <option value="Test">Test</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Venue</label>
                <input
                  type="text"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Wankhede Ground"
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Team Score</label>
                <input
                  type="text"
                  value={teamScore}
                  onChange={(e) => setTeamScore(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Opponent Score</label>
                <input
                  type="text"
                  value={opponentScore}
                  onChange={(e) => setOpponentScore(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Match Result</label>
              <input
                type="text"
                value={result}
                onChange={(e) => setResult(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </section>

          <section className="border-t border-slate-800 pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-200">Player Scorecard Entry</h3>
              <select
                value={playerId}
                onChange={(e) => setPlayerId(Number(e.target.value))}
                className="rounded-lg border border-slate-700 bg-[#08101E] px-3 py-1.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.jerseyNumber} {p.name} ({p.playerRole})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-800 bg-[#08101E]/70 p-4">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm font-medium text-white">
                  <input
                    type="checkbox"
                    checked={batted}
                    onChange={(e) => setBatted(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-600 accent-emerald-500"
                  />
                  Batting Performance
                </label>
                {batted && (
                  <span className="font-mono text-xs text-emerald-400 tabular-nums">
                    Live Strike Rate: {liveStrikeRate.toFixed(1)}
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
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Balls</label>
                    <input
                      type="number"
                      min={0}
                      value={ballsFaced}
                      onChange={(e) => setBallsFaced(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">4s</label>
                    <input
                      type="number"
                      min={0}
                      value={fours}
                      onChange={(e) => setFours(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">6s</label>
                    <input
                      type="number"
                      min={0}
                      value={sixes}
                      onChange={(e) => setSixes(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div className="flex items-end pb-1.5">
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={notOut}
                        onChange={(e) => setNotOut(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-600 accent-emerald-500"
                      />
                      Not Out
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-slate-800 bg-[#08101E]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm font-medium text-white">
                  <input
                    type="checkbox"
                    checked={bowled}
                    onChange={(e) => setBowled(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-600 accent-emerald-500"
                  />
                  Bowling Performance
                </label>
                {bowled && (
                  <span className="font-mono text-xs text-emerald-400 tabular-nums">
                    Economy: {liveEconomy.toFixed(2)} · Bowl Avg:{' '}
                    {wickets > 0 ? liveBowlAvg.toFixed(2) : '—'}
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
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Maidens</label>
                    <input
                      type="number"
                      min={0}
                      value={maidens}
                      onChange={(e) => setMaidens(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Runs</label>
                    <input
                      type="number"
                      min={0}
                      value={runsConceded}
                      onChange={(e) => setRunsConceded(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Wickets</label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={wickets}
                      onChange={(e) => setWickets(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">Wides</label>
                    <input
                      type="number"
                      min={0}
                      value={wides}
                      onChange={(e) => setWides(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-400">No Balls</label>
                    <input
                      type="number"
                      min={0}
                      value={noBalls}
                      onChange={(e) => setNoBalls(Number(e.target.value))}
                      className="w-full rounded-md border border-slate-700 bg-[#0F1A2E] px-2.5 py-1.5 text-sm text-white font-mono tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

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
              className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
            >
              {submitting ? 'Saving Match...' : 'Save Match & Stats'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
