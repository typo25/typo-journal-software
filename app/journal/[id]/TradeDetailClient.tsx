'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Trade } from '@/lib/db';
import TradeForm from '@/components/TradeForm';

function StatCard({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="bg-gray-700 rounded-lg p-4">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-lg font-semibold text-white">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function TradeDetailClient({ trade }: { trade: Trade }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const pnlColor = trade.pnl > 0 ? 'text-green-400' : trade.pnl < 0 ? 'text-red-400' : 'text-gray-400';
  const pnlSign = trade.pnl > 0 ? '+' : '';

  const statusStyles: Record<string, string> = {
    Win: 'bg-green-900 text-green-300 border-green-700',
    Loss: 'bg-red-900 text-red-300 border-red-700',
    Breakeven: 'bg-gray-700 text-gray-300 border-gray-600',
  };

  const handleDelete = async () => {
    if (!confirm('Permanently delete this trade?')) return;
    setDeleting(true);
    await fetch(`/api/trades/${trade.id}`, { method: 'DELETE' });
    router.push('/journal');
    router.refresh();
  };

  if (editing) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => setEditing(false)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">Edit Trade #{trade.id}</h1>
          </div>
        </div>
        <TradeForm mode="edit" initialData={trade} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/journal"
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-white">
                {trade.instrument} #{trade.id}
              </h1>
              <span
                className={`px-2 py-0.5 rounded text-sm border font-medium ${statusStyles[trade.status]}`}
              >
                {trade.status}
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-1">{trade.date} &middot; {trade.session} Session</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setEditing(true)}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2 bg-red-900 hover:bg-red-800 disabled:opacity-50 text-red-300 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </button>
        </div>
      </div>

      {/* P&L Big Number */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6 text-center">
        <p className="text-sm text-gray-400 mb-2">Total P&L</p>
        <p className={`text-5xl font-bold ${pnlColor}`}>
          {pnlSign}${trade.pnl.toFixed(2)}
        </p>
        {trade.r_multiple != null && (
          <p className="text-gray-400 mt-2">{trade.r_multiple}R</p>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Direction" value={
          <span className={trade.direction === 'Long' ? 'text-blue-400' : 'text-orange-400'}>
            {trade.direction}
          </span>
        } />
        <StatCard label="Entry" value={trade.entry_price.toFixed(2)} />
        <StatCard label="Exit" value={trade.exit_price.toFixed(2)} />
        <StatCard label="Contracts" value={trade.contracts} sub={`@ $${trade.tick_value}/tick`} />
      </div>

      {/* Psychology */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold text-white mb-4">Psychology</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-gray-400 mb-1">Emotional State</p>
            <p className="text-white">{trade.emotional_state || '-'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1">Followed Plan</p>
            <p className={trade.followed_plan ? 'text-green-400' : 'text-red-400'}>
              {trade.followed_plan ? 'Yes' : 'No'}
            </p>
          </div>
          {trade.setup_tags && (
            <div>
              <p className="text-xs text-gray-400 mb-1">Setup Tags</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {trade.setup_tags.split(',').map((tag) => (
                  <span key={tag.trim()} className="px-2 py-0.5 bg-gray-700 text-gray-300 rounded text-xs">
                    {tag.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Notes & Mistakes */}
      {(trade.notes || trade.mistakes) && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6 space-y-4">
          <h2 className="text-lg font-semibold text-white mb-4">Notes</h2>
          {trade.notes && (
            <div>
              <p className="text-xs text-gray-400 mb-1">Trade Notes</p>
              <p className="text-gray-300 text-sm whitespace-pre-wrap">{trade.notes}</p>
            </div>
          )}
          {trade.mistakes && (
            <div>
              <p className="text-xs text-gray-400 mb-1">Mistakes</p>
              <p className="text-red-300 text-sm whitespace-pre-wrap">{trade.mistakes}</p>
            </div>
          )}
        </div>
      )}

      {/* Screenshot */}
      {trade.screenshot_path && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Screenshot</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={trade.screenshot_path}
            alt="Trade screenshot"
            className="max-w-full rounded-lg border border-gray-600"
          />
        </div>
      )}

      {/* Metadata */}
      <div className="text-xs text-gray-600 text-right">
        Logged at {trade.created_at}
      </div>
    </div>
  );
}
