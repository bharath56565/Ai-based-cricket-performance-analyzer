import { useEffect, useState, type FormEvent } from 'react';
import { X, ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import type { Player, PlayerRole, User } from '../types/cricket';
import { isJsonResponse, localLogin, localRegister } from '../utils/localFallbackStore';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: User, createdPlayer?: Player) => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('24');
  const [playerRole, setPlayerRole] = useState<PlayerRole>('All-Rounder');
  const [battingStyle, setBattingStyle] = useState('Right-Hand Bat');
  const [bowlingStyle, setBowlingStyle] = useState('Right-Arm Medium');
  const [team, setTeam] = useState('Mumbai Strikers XI');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!(await isJsonResponse(res))) {
        const local = localLogin(username, password);
        if (!local.user) {
          setError(local.error || 'Login failed.');
          return;
        }
        onSuccess(local.user);
        onClose();
        return;
      }
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || 'Login failed.');
        return;
      }
      onSuccess(data.user);
      onClose();
    } catch {
      const local = localLogin(username, password);
      if (!local.user) {
        setError(local.error || 'Login failed.');
        return;
      }
      onSuccess(local.user);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          password,
          fullName,
          jerseyNumber: Number(jerseyNumber),
          playerRole,
          battingStyle,
          bowlingStyle,
          team,
        }),
      });
      if (!(await isJsonResponse(res))) {
        const local = localRegister({
          username,
          email,
          password,
          fullName,
          jerseyNumber: Number(jerseyNumber) || 24,
          playerRole,
          battingStyle,
          bowlingStyle,
          team,
        });
        if (!local.user) {
          setError(local.error || 'Registration failed.');
          return;
        }
        onSuccess(local.user, local.player);
        onClose();
        return;
      }
      const data = (await res.json()) as {
        user?: User;
        player?: Player;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setError(data.error || 'Registration failed.');
        return;
      }
      onSuccess(data.user, data.player);
      onClose();
    } catch {
      const local = localRegister({
        username,
        email,
        password,
        fullName,
        jerseyNumber: Number(jerseyNumber) || 24,
        playerRole,
        battingStyle,
        bowlingStyle,
        team,
      });
      if (!local.user) {
        setError(local.error || 'Registration failed.');
        return;
      }
      onSuccess(local.user, local.player);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoUser: string, demoPass: string) => {
    setMode('login');
    setUsername(demoUser);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#0F1A2E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h2 id="auth-modal-title" className="text-lg font-semibold text-white">
              {mode === 'login' ? 'Account Sign In' : 'Player Registration'}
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

        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#08101E] p-1 border border-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Login (Admin / Player)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              New Player Sign Up
            </button>
          </div>
        </div>

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4 p-6">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin or gowsibalan"
                className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="border-t border-slate-800 pt-3">
              <p className="mb-2 text-xs text-slate-400">Quick sample credentials:</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('admin', 'admin123')}
                  className="rounded-md border border-slate-700 bg-[#08101E] px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/50 hover:text-white"
                >
                  Admin (Coach)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('gowsibalan', 'player123')}
                  className="rounded-md border border-slate-700 bg-[#08101E] px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/50 hover:text-white"
                >
                  Batsman: gowsibalan
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('bharath', 'player123')}
                  className="rounded-md border border-slate-700 bg-[#08101E] px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/50 hover:text-white"
                >
                  Bowler: bharath
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('ashik', 'player123')}
                  className="rounded-md border border-slate-700 bg-[#08101E] px-3 py-1.5 text-xs text-slate-300 hover:border-emerald-500/50 hover:text-white"
                >
                  All-Rounder: ashik
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3.5 p-6">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Siddharth Patel"
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="siddharth"
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="siddharth@club.in"
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Player Role</label>
                <select
                  value={playerRole}
                  onChange={(e) => setPlayerRole(e.target.value as PlayerRole)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Batsman">Batsman</option>
                  <option value="Bowler">Bowler</option>
                  <option value="All-Rounder">All-Rounder</option>
                  <option value="Wicket-Keeper">Wicket-Keeper</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">Jersey #</label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={jerseyNumber}
                  onChange={(e) => setJerseyNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white font-mono focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Batting Style
                </label>
                <select
                  value={battingStyle}
                  onChange={(e) => setBattingStyle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Right-Hand Bat">Right-Hand Bat</option>
                  <option value="Left-Hand Bat">Left-Hand Bat</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Bowling Style
                </label>
                <select
                  value={bowlingStyle}
                  onChange={(e) => setBowlingStyle(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="Right-Arm Fast">Right-Arm Fast</option>
                  <option value="Right-Arm Medium">Right-Arm Medium</option>
                  <option value="Left-Arm Fast">Left-Arm Fast</option>
                  <option value="Right-Arm Off Spin">Right-Arm Off Spin</option>
                  <option value="Left-Arm Orthodox Spin">Left-Arm Orthodox Spin</option>
                  <option value="Leg Spin">Leg Spin</option>
                  <option value="None">None</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Team / Club</label>
              <input
                type="text"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#08101E] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
              >
                {loading ? 'Registering...' : 'Register Player'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
