'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Trade } from '@/lib/db';

type TradesResponse = {
  trades: Trade[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function PnlCell({ pnl }: { pnl: number }) {
  const color = pnl > 0 ? '#10b981' : pnl < 0 ? '#ef4444' : '#6b7280';
  const glow = pnl > 0 ? '0 0 12px rgba(16,185,129,0.35)' : pnl < 0 ? '0 0 12px rgba(239,68,68,0.3)' : 'none';
  const sign = pnl > 0 ? '+' : '';
  return (
    <span className="font-bold text-sm" style={{ color, textShadow: glow }}>
      {sign}${pnl.toFixed(2)}
    </span>
  );
}

function DirectionPill({ direction }: { direction: string }) {
  return (
    <span className="px-2 py-0.5 rounded-lg text-xs font-bold"
      style={{
        background: direction === 'Long' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
        color: direction === 'Long' ? '#10b981' : '#ef4444',
        border: `1px solid ${direction === 'Long' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
      }}>
      {direction === 'Long' ? '▲ L' : '▼ S'}
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, { bg: string; color: string; border: string }> = {
    Win:       { bg: 'rgba(16,185,129,0.08)', color: '#10b981', border: 'rgba(16,185,129,0.2)' },
    Loss:      { bg: 'rgba(239,68,68,0.08)', color: '#ef4444', border: 'rgba(239,68,68,0.2)' },
    Breakeven: { bg: 'rgba(107,114,128,0.1)', color: '#9ca3af', border: 'rgba(107,114,128,0.2)' },
  };
  const s = styles[status] || styles.Breakeven;
  return (
    <span className="px-2 py-0.5 rounded-lg text-xs font-semibold"
      style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      {status}
    </span>
  );
}

export default function JournalClient() {
  const [data, setData] = useState<TradesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({
    instrument: '', direction: '', dateFrom: '', dateTo: '', tag: '',
  });

  const fetchTrades = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: '25' });
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
    const res = await fetch(`/api/trades?${params}`);
    setData(await res.json());
    setLoading(false);
  }, [page, filters]);

  useEffect(() => { fetchTrades(); }, [fetchTrades]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(p => ({ ...p, [key]: value }));
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this trade?')) return;
    await fetch(`/api/trades/${id}`, { method: 'DELETE' });
    fetchTrades();
  };

  // Compute visible totals
  const visiblePnl = data?.trades.reduce((s, t) => s + t.pnl, 0) ?? 0;
  const visibleWins = data?.trades.filter(t => t.status === 'Win').length ?? 0;
  const visibleCount = data?.trades.length ?? 0;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Trade Journal</h1>
          <p className="text-sm mt-1" style={{ color: '#4b5563' }}>
            {data ? `${data.total} total trades` : '...'}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/import"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
            style={{ background: '#111116', border: '1px solid #1a1a22', color: '#9ca3af' }}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Import
          </Link>
          <Link href="/journal/new" className="btn-green">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Log Trade
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-4">
        <input type="text" placeholder="Instrument" value={filters.instrument}
          onChange={e => handleFilterChange('instrument', e.target.value)}
          className="input-dark" />
        <select value={filters.direction} onChange={e => handleFilterChange('direction', e.target.value)}
          className="select-dark">
          <option value="">All Directions</option>
          <option value="Long">Long</option>
          <option value="Short">Short</option>
        </select>
        <input type="date" value={filters.dateFrom}
          onChange={e => handleFilterChange('dateFrom', e.target.value)}
          className="input-dark" />
        <input type="date" value={filters.dateTo}
          onChange={e => handleFilterChange('dateTo', e.target.value)}
          className="input-dark" />
        <input type="text" placeholder="Tag / Setup" value={filters.tag}
          onChange={e => handleFilterChange('tag', e.target.value)}
          className="input-dark" />
      </div>

      {/* Visible summary row */}
      {data && data.trades.length > 0 && (
        <div className="flex items-center gap-4 mb-4 px-1">
          <span className="text-xs" style={{ color: '#4b5563' }}>
            Showing {data.trades.length} of {data.total}
          </span>
          <span className="text-xs" style={{ color: '#4b5563' }}>·</span>
          <span className="text-xs font-semibold"
            style={{ color: visiblePnl >= 0 ? '#10b981' : '#ef4444' }}>
            {visiblePnl >= 0 ? '+' : ''}${visiblePnl.toFixed(2)} P&L
          </span>
          <span className="text-xs" style={{ color: '#4b5563' }}>·</span>
          <span className="text-xs" style={{ color: '#4b5563' }}>
            {visibleWins}/{visibleCount} wins
          </span>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ background: '#0a0a0d', border: '1px solid #111118' }}>
        {loading ? (
          <div className="p-16 text-center">
            <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3" />
            <p style={{ color: '#4b5563' }} className="text-sm">Loading trades...</p>
          </div>
        ) : !data || data.trades.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: '#111116', border: '1px solid #1a1a22' }}>
              <svg className="w-7 h-7" style={{ color: '#3a3a50' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-white font-semibold mb-1">No trades found</p>
            <p className="text-sm mb-5" style={{ color: '#4b5563' }}>Log your first trade or import from a broker CSV</p>
            <div className="flex gap-3 justify-center">
              <Link href="/journal/new" className="btn-green text-sm">Log Trade</Link>
              <Link href="/import" className="btn-ghost text-sm">Import CSV</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid #111118' }}>
                    {['Date', 'Symbol', 'Dir', 'Entry', 'Exit', 'Qty', 'P&L', 'R', 'Session', 'Status', 'Tags', ''].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider"
                        style={{ color: '#3a3a50' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.trades.map((trade, i) => (
                    <tr key={trade.id} className="trade-row transition-colors"
                      style={{ borderBottom: i < data.trades.length - 1 ? '1px solid #0f0f14' : 'none' }}>
                      <td className="px-4 py-3.5 text-xs" style={{ color: '#6b7280' }}>{trade.date}</td>
                      <td className="px-4 py-3.5 font-bold text-white">{trade.instrument}</td>
                      <td className="px-4 py-3.5"><DirectionPill direction={trade.direction} /></td>
                      <td className="px-4 py-3.5 text-xs" style={{ color: '#9ca3af' }}>{trade.entry_price.toFixed(2)}</td>
                      <td className="px-4 py-3.5 text-xs" style={{ color: '#9ca3af' }}>{trade.exit_price.toFixed(2)}</td>
                      <td className="px-4 py-3.5 text-xs" style={{ color: '#6b7280' }}>{trade.contracts}</td>
                      <td className="px-4 py-3.5"><PnlCell pnl={trade.pnl} /></td>
                      <td className="px-4 py-3.5 text-xs" style={{ color: '#6b7280' }}>
                        {trade.r_multiple != null ? <span style={{ color: '#9ca3af' }}>{Number(trade.r_multiple).toFixed(1)}R</span> : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs" style={{ color: '#6b7280' }}>{trade.session}</td>
                      <td className="px-4 py-3.5"><StatusPill status={trade.status} /></td>
                      <td className="px-4 py-3.5">
                        {trade.setup_tags ? (
                          <div className="flex flex-wrap gap-1">
                            {trade.setup_tags.split(',').slice(0, 2).map(tag => (
                              <span key={tag.trim()} className="px-1.5 py-0.5 rounded-md text-[10px] font-medium"
                                style={{ background: '#111116', color: '#6b7280', border: '1px solid #1a1a22' }}>
                                {tag.trim()}
                              </span>
                            ))}
                          </div>
                        ) : <span style={{ color: '#2a2a35' }}>—</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <Link href={`/journal/${trade.id}`}
                            className="p-1.5 rounded-lg transition-colors hover:bg-white/5"
                            style={{ color: '#4b5563' }} title="View">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </Link>
                          <button onClick={() => handleDelete(trade.id)}
                            className="p-1.5 rounded-lg transition-colors hover:bg-red-500/10"
                            style={{ color: '#3a3a50' }} title="Delete">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid #111118' }}>
                <p className="text-xs" style={{ color: '#4b5563' }}>
                  Page {data.page} of {data.totalPages}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-30"
                    style={{ background: '#111116', border: '1px solid #1a1a22', color: '#9ca3af' }}>
                    ← Prev
                  </button>
                  <button onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page === data.totalPages}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-30"
                    style={{ background: '#111116', border: '1px solid #1a1a22', color: '#9ca3af' }}>
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
