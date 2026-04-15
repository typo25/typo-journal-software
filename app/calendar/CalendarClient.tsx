'use client';

import { useState } from 'react';
import Link from 'next/link';

type DayStat = {
  date: string;
  trade_count: number;
  total_pnl: number;
  wins: number;
  losses: number;
};

type Props = {
  statsMap: Record<string, DayStat>;
  earliest: string | null;
  latest: string | null;
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

function getPnlColor(pnl: number, max: number): string {
  if (pnl === 0) return '';
  const intensity = Math.min(Math.abs(pnl) / (max || 1), 1);
  if (pnl > 0) {
    if (intensity > 0.8) return 'bg-emerald-500/30 border-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.3)]';
    if (intensity > 0.5) return 'bg-emerald-600/20 border-emerald-500/30';
    if (intensity > 0.2) return 'bg-emerald-700/15 border-emerald-600/20';
    return 'bg-emerald-900/10 border-emerald-800/20';
  } else {
    if (intensity > 0.8) return 'bg-red-500/30 border-red-400/50 shadow-[0_0_12px_rgba(239,68,68,0.3)]';
    if (intensity > 0.5) return 'bg-red-600/20 border-red-500/30';
    if (intensity > 0.2) return 'bg-red-700/15 border-red-600/20';
    return 'bg-red-900/10 border-red-800/20';
  }
}

export default function CalendarClient({ statsMap, earliest, latest }: Props) {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const firstDay = new Date(currentYear, currentMonth, 1);
  const lastDay = new Date(currentYear, currentMonth + 1, 0);
  const startPad = firstDay.getDay(); // 0=Sun
  const totalDays = lastDay.getDate();

  // Get month stats
  const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
  const monthStats = Object.entries(statsMap)
    .filter(([d]) => d.startsWith(monthPrefix))
    .map(([, s]) => s);

  const monthPnl = monthStats.reduce((sum, s) => sum + s.total_pnl, 0);
  const monthTrades = monthStats.reduce((sum, s) => sum + s.trade_count, 0);
  const monthWins = monthStats.reduce((sum, s) => sum + s.wins, 0);
  const monthLosses = monthStats.reduce((sum, s) => sum + s.losses, 0);
  const tradingDays = monthStats.length;
  const greenDays = monthStats.filter(s => s.total_pnl > 0).length;

  // Max abs PnL for color scaling
  const allPnls = Object.values(statsMap).map(s => Math.abs(s.total_pnl));
  const maxPnl = allPnls.length > 0 ? Math.max(...allPnls) : 1;

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentYear(y => y - 1); setCurrentMonth(11); }
    else setCurrentMonth(m => m - 1);
    setSelectedDay(null);
  };
  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentYear(y => y + 1); setCurrentMonth(0); }
    else setCurrentMonth(m => m + 1);
    setSelectedDay(null);
  };

  const goToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
  };

  // Build calendar grid
  const cells: (number | null)[] = [
    ...Array(startPad).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];
  // Pad to complete last row
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedStat = selectedDay ? statsMap[selectedDay] : null;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Calendar</h1>
          <p className="text-gray-500 text-sm mt-1">Monthly P&amp;L heat map</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={goToday}
            className="px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white bg-[#1a1a22] hover:bg-[#22222c] border border-[#2a2a35] rounded-lg transition-colors">
            Today
          </button>
          <button onClick={prevMonth}
            className="p-2 text-gray-400 hover:text-white bg-[#1a1a22] hover:bg-[#22222c] border border-[#2a2a35] rounded-lg transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span className="text-white font-bold text-lg min-w-[180px] text-center">
            {MONTHS[currentMonth]} {currentYear}
          </span>
          <button onClick={nextMonth}
            className="p-2 text-gray-400 hover:text-white bg-[#1a1a22] hover:bg-[#22222c] border border-[#2a2a35] rounded-lg transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Month summary bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {[
          { label: 'Month P&L', value: `${monthPnl >= 0 ? '+' : ''}$${monthPnl.toFixed(0)}`, color: monthPnl >= 0 ? 'text-emerald-400' : 'text-red-400', glow: monthPnl >= 0 },
          { label: 'Trades', value: String(monthTrades), color: 'text-white' },
          { label: 'Trading Days', value: `${greenDays}/${tradingDays}`, color: 'text-white' },
          { label: 'Wins / Losses', value: `${monthWins} / ${monthLosses}`, color: 'text-white' },
          { label: 'Win Rate', value: (monthWins + monthLosses) > 0 ? `${Math.round(monthWins / (monthWins + monthLosses) * 100)}%` : '--', color: (monthWins + monthLosses) > 0 && monthWins >= monthLosses ? 'text-emerald-400' : 'text-red-400' },
        ].map(stat => (
          <div key={stat.label} className="bg-[#111116] border border-[#1a1a22] rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="bg-[#111116] border border-[#1a1a22] rounded-2xl overflow-hidden mb-6">
        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-[#1a1a22]">
          {DAYS.map(d => (
            <div key={d} className="py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-widest">
              {d}
            </div>
          ))}
        </div>

        {/* Cells */}
        <div className="grid grid-cols-7">
          {cells.map((day, i) => {
            if (day === null) {
              return <div key={`pad-${i}`} className="min-h-[90px] border-b border-r border-[#1a1a22] last:border-r-0" />;
            }

            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const stat = statsMap[dateStr];
            const isToday = today.getFullYear() === currentYear && today.getMonth() === currentMonth && today.getDate() === day;
            const isSelected = selectedDay === dateStr;
            const colorClass = stat ? getPnlColor(stat.total_pnl, maxPnl) : '';
            const isWeekend = (i % 7 === 0 || i % 7 === 6);

            return (
              <div
                key={dateStr}
                onClick={() => setSelectedDay(isSelected ? null : dateStr)}
                className={`
                  min-h-[90px] border-b border-r border-[#1a1a22] last:border-r-0 p-2
                  cursor-pointer transition-all duration-150 group relative
                  ${isWeekend && !stat ? 'bg-[#0a0a0e]' : ''}
                  ${colorClass}
                  ${isSelected ? 'ring-2 ring-emerald-500/50 ring-inset' : ''}
                  ${!stat ? 'hover:bg-white/[0.02]' : 'hover:brightness-125'}
                `}
              >
                {/* Day number */}
                <div className={`
                  w-7 h-7 rounded-lg flex items-center justify-center text-sm font-medium mb-1 transition-colors
                  ${isToday ? 'bg-emerald-500 text-black font-bold' : stat ? 'text-white' : 'text-gray-600'}
                `}>
                  {day}
                </div>

                {stat && (
                  <div className="space-y-0.5">
                    <p className={`text-xs font-bold ${stat.total_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {stat.total_pnl >= 0 ? '+' : ''}${Math.round(stat.total_pnl)}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      {stat.trade_count} trade{stat.trade_count !== 1 ? 's' : ''}
                      {' · '}{stat.wins}W{stat.losses > 0 ? `/${stat.losses}L` : ''}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected day panel */}
      {selectedDay && (
        <div className="bg-[#111116] border border-[#1a1a22] rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white">{selectedDay}</h2>
            {selectedStat && (
              <span className={`text-2xl font-bold ${selectedStat.total_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}
                style={{ textShadow: selectedStat.total_pnl >= 0 ? '0 0 20px rgba(16,185,129,0.5)' : '0 0 20px rgba(239,68,68,0.4)' }}>
                {selectedStat.total_pnl >= 0 ? '+' : ''}${selectedStat.total_pnl.toFixed(2)}
              </span>
            )}
          </div>
          {selectedStat ? (
            <div className="flex items-center gap-6 mb-4">
              <span className="text-sm text-gray-400">{selectedStat.trade_count} trades</span>
              <span className="text-sm text-emerald-400">{selectedStat.wins} wins</span>
              <span className="text-sm text-red-400">{selectedStat.losses} losses</span>
              {(selectedStat.wins + selectedStat.losses) > 0 && (
                <span className="text-sm text-gray-400">
                  {Math.round(selectedStat.wins / (selectedStat.wins + selectedStat.losses) * 100)}% WR
                </span>
              )}
            </div>
          ) : (
            <p className="text-gray-500 text-sm mb-4">No trades on this day.</p>
          )}
          <div className="flex gap-3">
            <Link href={`/journal?dateFrom=${selectedDay}&dateTo=${selectedDay}`}
              className="btn-green text-sm">
              View Trades
            </Link>
            <Link href={`/sessions/new`}
              className="btn-ghost text-sm">
              Log Session
            </Link>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span>Legend:</span>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-emerald-500/30 border border-emerald-400/50" />
          <span>Big win</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-emerald-700/15 border border-emerald-600/20" />
          <span>Small win</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-red-700/15 border border-red-600/20" />
          <span>Small loss</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 rounded bg-red-500/30 border border-red-400/50" />
          <span>Big loss</span>
        </div>
      </div>
    </div>
  );
}
