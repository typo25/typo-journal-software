'use client';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, Legend,
} from 'recharts';
import { Trade, Rule } from '@/lib/db';

type RuleStat = { id: number; name: string; category: string; total_trades: number; followed_count: number };

type Props = {
  trades: Trade[];
  rules: Rule[];
  ruleStats: RuleStat[];
};

function StatCard({ label, value, sub, color, icon }: {
  label: string; value: string; sub?: string; color?: string; icon?: React.ReactNode;
}) {
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
      <div className="flex items-start justify-between mb-2">
        <p className="text-xs text-gray-400">{label}</p>
        {icon && <div className="text-gray-600">{icon}</div>}
      </div>
      <p className={`text-2xl font-bold ${color || 'text-white'}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
    </div>
  );
}

function computeConsecutive(trades: Trade[]) {
  let maxWin = 0, maxLoss = 0, curWin = 0, curLoss = 0;
  for (const t of trades) {
    if (t.status === 'Win') { curWin++; curLoss = 0; maxWin = Math.max(maxWin, curWin); }
    else if (t.status === 'Loss') { curLoss++; curWin = 0; maxLoss = Math.max(maxLoss, curLoss); }
    else { curWin = 0; curLoss = 0; }
  }
  return { maxWin, maxLoss };
}

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean; payload?: { value: number; name: string }[]; label?: string;
}) => {
  if (!active || !payload) return null;
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-3 text-sm shadow-xl">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className={p.value >= 0 ? 'text-green-400' : 'text-red-400'}>
          {p.name}: {typeof p.value === 'number' && p.name.includes('$') ? `$${p.value.toFixed(2)}` : p.value}
        </p>
      ))}
    </div>
  );
};

export default function DashboardClient({ trades, ruleStats }: Props) {
  if (trades.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-gray-400">No trades yet. Log your first trade to see analytics.</p>
      </div>
    );
  }

  const wins = trades.filter(t => t.status === 'Win');
  const losses = trades.filter(t => t.status === 'Loss');
  const totalPnl = trades.reduce((s, t) => s + t.pnl, 0);
  const winRate = (wins.length / trades.length) * 100;
  const avgWin = wins.length > 0 ? wins.reduce((s, t) => s + t.pnl, 0) / wins.length : 0;
  const avgLoss = losses.length > 0 ? losses.reduce((s, t) => s + t.pnl, 0) / losses.length : 0;
  const tradesWithR = trades.filter(t => t.r_multiple != null);
  const avgR = tradesWithR.length > 0 ? tradesWithR.reduce((s, t) => s + (t.r_multiple || 0), 0) / tradesWithR.length : null;
  const profitFactor = losses.length > 0 && Math.abs(avgLoss) > 0 ? Math.abs(avgWin) / Math.abs(avgLoss) : null;

  // Trade expectancy
  const expectancy = (winRate / 100) * avgWin + ((100 - winRate) / 100) * avgLoss;

  // Max consecutive wins/losses
  const { maxWin, maxLoss } = computeConsecutive(trades);

  // Cumulative P&L over time
  let cumPnl = 0;
  const pnlOverTime = trades.map(t => {
    cumPnl += t.pnl;
    return { date: t.date, pnl: parseFloat(cumPnl.toFixed(2)) };
  });

  // By instrument
  const instrMap: Record<string, { wins: number; losses: number; total: number; pnl: number }> = {};
  for (const t of trades) {
    if (!instrMap[t.instrument]) instrMap[t.instrument] = { wins: 0, losses: 0, total: 0, pnl: 0 };
    instrMap[t.instrument].total++;
    instrMap[t.instrument].pnl += t.pnl;
    if (t.status === 'Win') instrMap[t.instrument].wins++;
    else if (t.status === 'Loss') instrMap[t.instrument].losses++;
  }
  const instrData = Object.entries(instrMap)
    .map(([instrument, s]) => ({ instrument, trades: s.total, pnl: parseFloat(s.pnl.toFixed(2)), winRate: parseFloat(((s.wins / s.total) * 100).toFixed(1)) }))
    .sort((a, b) => b.trades - a.trades);

  // By setup tag
  const tagMap: Record<string, { wins: number; losses: number; total: number; pnl: number }> = {};
  for (const t of trades) {
    if (!t.setup_tags) continue;
    for (const rawTag of t.setup_tags.split(',')) {
      const tag = rawTag.trim();
      if (!tag) continue;
      if (!tagMap[tag]) tagMap[tag] = { wins: 0, losses: 0, total: 0, pnl: 0 };
      tagMap[tag].total++;
      tagMap[tag].pnl += t.pnl;
      if (t.status === 'Win') tagMap[tag].wins++;
      else if (t.status === 'Loss') tagMap[tag].losses++;
    }
  }
  const tagData = Object.entries(tagMap)
    .map(([tag, s]) => ({ tag, trades: s.total, wins: s.wins, losses: s.losses, pnl: parseFloat(s.pnl.toFixed(2)), winRate: parseFloat(((s.wins / s.total) * 100).toFixed(1)) }))
    .sort((a, b) => b.trades - a.trades);

  // By strategy
  const stratMap: Record<string, { wins: number; losses: number; total: number; pnl: number }> = {};
  for (const t of trades) {
    const strat = t.strategy || 'Untagged';
    if (!stratMap[strat]) stratMap[strat] = { wins: 0, losses: 0, total: 0, pnl: 0 };
    stratMap[strat].total++;
    stratMap[strat].pnl += t.pnl;
    if (t.status === 'Win') stratMap[strat].wins++;
    else if (t.status === 'Loss') stratMap[strat].losses++;
  }
  const stratData = Object.entries(stratMap)
    .map(([strat, s]) => ({ strat, trades: s.total, pnl: parseFloat(s.pnl.toFixed(2)), winRate: parseFloat(((s.wins / s.total) * 100).toFixed(1)) }))
    .sort((a, b) => b.trades - a.trades);

  // Session breakdown
  const sessionMap: Record<string, { wins: number; total: number; pnl: number }> = {};
  for (const t of trades) {
    if (!sessionMap[t.session]) sessionMap[t.session] = { wins: 0, total: 0, pnl: 0 };
    sessionMap[t.session].total++;
    sessionMap[t.session].pnl += t.pnl;
    if (t.status === 'Win') sessionMap[t.session].wins++;
  }
  const sessionData = Object.entries(sessionMap)
    .map(([session, s]) => ({ session, trades: s.total, pnl: parseFloat(s.pnl.toFixed(2)), winRate: parseFloat(((s.wins / s.total) * 100).toFixed(1)) }));

  // Emotion breakdown
  const emotionMap: Record<string, { count: number; pnl: number; wins: number }> = {};
  for (const t of trades) {
    const e = t.emotional_state || 'Not recorded';
    if (!emotionMap[e]) emotionMap[e] = { count: 0, pnl: 0, wins: 0 };
    emotionMap[e].count++;
    emotionMap[e].pnl += t.pnl;
    if (t.status === 'Win') emotionMap[e].wins++;
  }
  const emotionData = Object.entries(emotionMap).sort((a, b) => b[1].count - a[1].count);

  const EMOTION_COLORS: Record<string, string> = {
    Calm: '#10B981', Focused: '#3B82F6', Anxious: '#F59E0B',
    Overconfident: '#F97316', Distracted: '#EF4444', 'Not recorded': '#6B7280',
  };

  const pnlColor = totalPnl >= 0 ? 'text-green-400' : 'text-red-400';

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 text-sm mt-1">Performance analytics across {trades.length} trades</p>
      </div>

      {/* Top stats — Row 1 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <StatCard label="Net P&L" value={`${totalPnl >= 0 ? '+' : ''}$${totalPnl.toFixed(2)}`} color={pnlColor} />
        <StatCard
          label="Win Rate"
          value={`${winRate.toFixed(1)}%`}
          sub={`${wins.length}W · ${losses.length}L · ${trades.length - wins.length - losses.length}BE`}
          color={winRate >= 50 ? 'text-green-400' : 'text-red-400'}
        />
        <StatCard
          label="Trade Expectancy"
          value={`${expectancy >= 0 ? '+' : ''}$${expectancy.toFixed(2)}`}
          sub="per trade average"
          color={expectancy >= 0 ? 'text-green-400' : 'text-red-400'}
        />
        <StatCard
          label="Avg R"
          value={avgR != null ? `${avgR.toFixed(2)}R` : '--'}
          sub={profitFactor != null ? `PF: ${profitFactor.toFixed(2)}` : undefined}
        />
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label="Avg Win" value={`$${avgWin.toFixed(0)}`} color="text-green-400" />
        <StatCard label="Avg Loss" value={`-$${Math.abs(avgLoss).toFixed(0)}`} color="text-red-400" />
        <StatCard
          label="Max Consec. Wins"
          value={String(maxWin)}
          color="text-green-400"
        />
        <StatCard
          label="Max Consec. Losses"
          value={String(maxLoss)}
          color="text-red-400"
        />
      </div>

      {/* Cumulative P&L Chart */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
        <h2 className="text-base font-semibold text-white mb-4">Cumulative P&L</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={pnlOverTime}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis dataKey="date" tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} />
            <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} tickFormatter={(v) => `$${v}`} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="pnl" name="Cumulative P&L $" stroke="#10B981" strokeWidth={2}
              dot={false} activeDot={{ r: 4, fill: '#10B981' }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Rule Adherence */}
      {ruleStats.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
          <h2 className="text-base font-semibold text-white mb-4">Rule Adherence</h2>
          <div className="space-y-3">
            {ruleStats.map((rs) => {
              const pct = rs.total_trades > 0 ? Math.round((rs.followed_count / rs.total_trades) * 100) : null;
              return (
                <div key={rs.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-300">{rs.name}</span>
                    <span className={
                      pct === null ? 'text-gray-500' :
                      pct >= 80 ? 'text-green-400' :
                      pct >= 50 ? 'text-yellow-400' : 'text-red-400'
                    }>
                      {pct !== null ? `${pct}%` : 'No data'}
                    </span>
                  </div>
                  {pct !== null && (
                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* By Instrument */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">By Instrument</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={instrData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="instrument" tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} />
              <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} tickFormatter={(v) => `$${v}`} />
              <Tooltip contentStyle={{ background: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} labelStyle={{ color: '#9CA3AF' }} formatter={(v) => [`$${Number(v).toFixed(0)}`, 'P&L']} />
              <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                {instrData.map((e, i) => <Cell key={i} fill={e.pnl >= 0 ? '#10B981' : '#EF4444'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-1.5">
            {instrData.map(row => (
              <div key={row.instrument} className="flex items-center justify-between text-sm">
                <span className="text-gray-300 font-medium w-16">{row.instrument}</span>
                <span className="text-gray-400 text-xs">{row.trades} trades · {row.winRate}% WR</span>
                <span className={row.pnl >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {row.pnl >= 0 ? '+' : ''}${row.pnl.toFixed(0)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* By Session */}
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">By Session</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={sessionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="session" tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} />
              <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} tickFormatter={(v) => `$${v}`} />
              <Tooltip contentStyle={{ background: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} labelStyle={{ color: '#9CA3AF' }} formatter={(v) => [`$${Number(v).toFixed(0)}`, 'P&L']} />
              <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                {sessionData.map((e, i) => <Cell key={i} fill={e.pnl >= 0 ? '#10B981' : '#EF4444'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-1.5">
            {sessionData.map(row => (
              <div key={row.session} className="flex items-center justify-between text-sm">
                <span className="text-gray-300 font-medium w-20">{row.session}</span>
                <span className="text-gray-400 text-xs">{row.trades} trades · {row.winRate}% WR</span>
                <span className={row.pnl >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {row.pnl >= 0 ? '+' : ''}${row.pnl.toFixed(0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* By Setup Tag */}
      {tagData.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
          <h2 className="text-base font-semibold text-white mb-4">By Setup Tag</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={tagData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="tag" tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} />
                <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} tickLine={false} axisLine={{ stroke: '#374151' }} />
                <Tooltip contentStyle={{ background: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} labelStyle={{ color: '#9CA3AF' }} />
                <Legend wrapperStyle={{ color: '#9CA3AF', fontSize: 11 }} />
                <Bar dataKey="wins" name="Wins" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="losses" name="Losses" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {tagData.map(row => (
                <div key={row.tag} className="flex items-center justify-between text-sm">
                  <span className="px-2 py-0.5 bg-gray-700 text-gray-300 rounded text-xs">{row.tag}</span>
                  <span className="text-gray-400 text-xs">{row.trades} · {row.winRate}% WR</span>
                  <span className={row.pnl >= 0 ? 'text-green-400' : 'text-red-400'}>
                    {row.pnl >= 0 ? '+' : ''}${row.pnl.toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* By Strategy */}
      {stratData.some(s => s.strat !== 'Untagged') && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
          <h2 className="text-base font-semibold text-white mb-4">By Strategy</h2>
          <div className="space-y-2">
            {stratData.map(row => (
              <div key={row.strat} className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-300">{row.strat}</span>
                    <div className="flex gap-3">
                      <span className="text-gray-400 text-xs">{row.trades} trades · {row.winRate}% WR</span>
                      <span className={row.pnl >= 0 ? 'text-green-400 text-xs' : 'text-red-400 text-xs'}>
                        {row.pnl >= 0 ? '+' : ''}${row.pnl.toFixed(0)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${row.winRate >= 50 ? 'bg-green-500' : 'bg-red-500'}`}
                      style={{ width: `${row.winRate}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Emotion Breakdown */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
        <h2 className="text-base font-semibold text-white mb-4">Emotional State Performance</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {emotionData.map(([emotion, stats]) => (
            <div key={emotion} className="bg-gray-700 rounded-xl p-3 text-center"
              style={{ borderTop: `3px solid ${EMOTION_COLORS[emotion] || '#6B7280'}` }}>
              <p className="text-sm font-medium text-white truncate">{emotion}</p>
              <p className="text-xl font-bold text-white mt-1">{stats.count}</p>
              <p className="text-xs text-gray-400">{((stats.wins / stats.count) * 100).toFixed(0)}% WR</p>
              <p className={`text-xs mt-1 font-medium ${stats.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {stats.pnl >= 0 ? '+' : ''}${stats.pnl.toFixed(0)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
