'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Session, Trade } from '@/lib/db';
import SessionForm from '@/components/SessionForm';

type Props = {
  session: Session;
  trades: Trade[];
};

const GRADE_COLOR: Record<string, string> = {
  A: 'text-green-400 border-green-500',
  B: 'text-blue-400 border-blue-500',
  C: 'text-yellow-400 border-yellow-500',
  D: 'text-orange-400 border-orange-500',
  F: 'text-red-400 border-red-500',
};

export default function SessionDetailClient({ session, trades }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const totalPnl = trades.reduce((s, t) => s + t.pnl, 0);
  const wins = trades.filter(t => t.status === 'Win').length;
  const losses = trades.filter(t => t.status === 'Loss').length;
  const winRate = trades.length > 0 ? (wins / trades.length * 100).toFixed(0) : '--';

  const handleDelete = async () => {
    if (!confirm('Delete this session?')) return;
    await fetch(`/api/sessions/${session.id}`, { method: 'DELETE' });
    router.push('/sessions');
  };

  if (editing) {
    return (
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6">Edit Session — {session.date}</h1>
        <SessionForm mode="edit" initialData={session} onSaved={() => { setEditing(false); router.refresh(); }} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-white">{session.date}</h1>
            {session.grade && (
              <span className={`px-3 py-1 rounded-lg text-lg font-bold border ${GRADE_COLOR[session.grade] || 'text-gray-400 border-gray-600'}`}>
                {session.grade}
              </span>
            )}
          </div>
          {session.mental_state && (
            <p className="text-gray-400 text-sm">Mental state: {session.mental_state}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setEditing(true)}
            className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
          >
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="px-3 py-1.5 bg-red-900/50 hover:bg-red-900 text-red-400 rounded-lg text-sm transition-colors"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Trade stats for the day */}
      {trades.length > 0 && (
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
            <p className={`text-xl font-bold ${totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {totalPnl >= 0 ? '+' : ''}${totalPnl.toFixed(0)}
            </p>
            <p className="text-xs text-gray-400 mt-1">Day P&L</p>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
            <p className="text-xl font-bold text-white">{trades.length}</p>
            <p className="text-xs text-gray-400 mt-1">Trades</p>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
            <p className={`text-xl font-bold ${Number(winRate) >= 50 ? 'text-green-400' : 'text-red-400'}`}>
              {winRate}%
            </p>
            <p className="text-xs text-gray-400 mt-1">Win Rate</p>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
            <p className="text-xl font-bold text-white">{wins}W / {losses}L</p>
            <p className="text-xs text-gray-400 mt-1">Record</p>
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="space-y-4 mb-6">
        {session.pre_market_notes && (
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Pre-Market Notes</h2>
            <p className="text-gray-200 text-sm whitespace-pre-wrap">{session.pre_market_notes}</p>
          </div>
        )}
        {session.market_conditions && (
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Market Conditions</h2>
            <p className="text-gray-200 text-sm whitespace-pre-wrap">{session.market_conditions}</p>
          </div>
        )}
        {session.post_market_notes && (
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Post-Market Review</h2>
            <p className="text-gray-200 text-sm whitespace-pre-wrap">{session.post_market_notes}</p>
          </div>
        )}
        {session.followed_routine ? (
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Followed pre-market routine
          </div>
        ) : null}
      </div>

      {/* Trades for the day */}
      {trades.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">Trades</h2>
          <div className="space-y-2">
            {trades.map((t) => (
              <Link
                key={t.id}
                href={`/journal/${t.id}`}
                className="flex items-center justify-between bg-gray-800 border border-gray-700 hover:border-gray-500 rounded-xl px-4 py-3 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${t.direction === 'Long' ? 'bg-green-400/10 text-green-400' : 'bg-red-400/10 text-red-400'}`}>
                    {t.direction}
                  </span>
                  <span className="text-white text-sm font-medium">{t.instrument}</span>
                  {t.setup_tags && (
                    <span className="text-gray-400 text-xs">{t.setup_tags.split(',')[0].trim()}</span>
                  )}
                </div>
                <span className={`font-semibold text-sm ${t.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(0)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {trades.length === 0 && (
        <div className="text-center py-8 text-gray-500 text-sm">
          No trades logged for this date.{' '}
          <Link href="/journal/new" className="text-green-400 hover:underline">Log a trade</Link>
        </div>
      )}
    </div>
  );
}
