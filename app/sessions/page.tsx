import Link from 'next/link';
import db from '@/lib/db';
import { Session } from '@/lib/db';

const GRADE_COLOR: Record<string, string> = {
  A: 'text-green-400 bg-green-400/10',
  B: 'text-blue-400 bg-blue-400/10',
  C: 'text-yellow-400 bg-yellow-400/10',
  D: 'text-orange-400 bg-orange-400/10',
  F: 'text-red-400 bg-red-400/10',
};

const MENTAL_COLOR: Record<string, string> = {
  Excellent: 'text-green-400',
  Good: 'text-emerald-400',
  Neutral: 'text-gray-400',
  Poor: 'text-orange-400',
  Terrible: 'text-red-400',
};

export default function SessionsPage() {
  const sessions = db.prepare('SELECT * FROM sessions ORDER BY date DESC').all() as Session[];

  // Attach trade counts to each session
  const tradeCounts = db.prepare(`
    SELECT date, COUNT(*) as count,
      SUM(pnl) as total_pnl,
      SUM(CASE WHEN status = 'Win' THEN 1 ELSE 0 END) as wins
    FROM trades GROUP BY date
  `).all() as { date: string; count: number; total_pnl: number; wins: number }[];
  const tradeMap = Object.fromEntries(tradeCounts.map(t => [t.date, t]));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Session Journal</h1>
          <p className="text-gray-400 text-sm mt-1">Daily trading day notes, mindset, and grade</p>
        </div>
        <Link
          href="/sessions/new"
          className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Log Session
        </Link>
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-16 bg-gray-800 border border-gray-700 rounded-xl">
          <div className="w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-white font-medium mb-1">No sessions logged</p>
          <p className="text-gray-400 text-sm">Start journaling your trading days to track patterns.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const trades = tradeMap[session.date];
            return (
              <Link
                key={session.id}
                href={`/sessions/${session.id}`}
                className="block bg-gray-800 border border-gray-700 hover:border-gray-500 rounded-xl p-5 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-white font-semibold">{session.date}</span>
                      {session.grade && (
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${GRADE_COLOR[session.grade] || 'text-gray-400 bg-gray-700'}`}>
                          {session.grade}
                        </span>
                      )}
                      {session.mental_state && (
                        <span className={`text-xs ${MENTAL_COLOR[session.mental_state] || 'text-gray-400'}`}>
                          {session.mental_state}
                        </span>
                      )}
                      {session.followed_routine ? (
                        <span className="text-xs text-green-400">✓ Routine</span>
                      ) : null}
                    </div>
                    {session.pre_market_notes && (
                      <p className="text-gray-400 text-sm line-clamp-1">{session.pre_market_notes}</p>
                    )}
                  </div>

                  {trades && (
                    <div className="text-right shrink-0">
                      <p className={`text-lg font-bold ${trades.total_pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {trades.total_pnl >= 0 ? '+' : ''}${trades.total_pnl.toFixed(0)}
                      </p>
                      <p className="text-xs text-gray-400">
                        {trades.count} trades · {trades.count > 0 ? Math.round((trades.wins / trades.count) * 100) : 0}% WR
                      </p>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
