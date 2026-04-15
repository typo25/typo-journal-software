'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

type ParsedTrade = {
  instrument: string;
  direction: string;
  entry_price: number;
  exit_price: number;
  contracts: number;
  pnl: number;
  date: string;
  status: string;
  commission?: number;
  entry_time?: string;
};

type PreviewResult = {
  trades: ParsedTrade[];
  total: number;
  broker: string;
};

const BROKERS = [
  {
    id: 'auto',
    name: 'Auto-Detect',
    icon: '🔍',
    desc: 'Automatically detect format from CSV headers',
  },
  {
    id: 'ninjatrader',
    name: 'NinjaTrader',
    icon: '🥷',
    desc: 'Export from NinjaTrader → Account Performance → Trades',
  },
  {
    id: 'tradovate',
    name: 'Tradovate',
    icon: '📊',
    desc: 'Export from Tradovate → Reports → Trade History',
  },
  {
    id: 'topstep',
    name: 'Topstep / Apex',
    icon: '🏆',
    desc: 'Funded account CSV export',
  },
  {
    id: 'generic',
    name: 'Generic CSV',
    icon: '📄',
    desc: 'Any CSV with headers: symbol, side, qty, price, pnl, date',
  },
];

export default function ImportClient() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [broker, setBroker] = useState('auto');
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError('');
    setPreview(null);
    setSuccess('');
    const reader = new FileReader();
    reader.onload = (ev) => setCsvText(String(ev.target?.result ?? ''));
    reader.readAsText(file);
  };

  const handlePreview = async () => {
    if (!csvText) { setError('Please select a CSV file first.'); return; }
    setLoading(true);
    setError('');
    setPreview(null);
    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv: csvText, broker: broker === 'auto' ? undefined : broker, preview: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Preview failed');
      setPreview(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
    setLoading(false);
  };

  const handleImport = async () => {
    if (!csvText) return;
    setImporting(true);
    setError('');
    try {
      const res = await fetch('/api/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv: csvText, broker: broker === 'auto' ? undefined : broker, preview: false }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Import failed');
      setSuccess(`Successfully imported ${json.imported} trades!`);
      setTimeout(() => router.push('/journal'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
    setImporting(false);
  };

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Import Trades</h1>
        <p className="text-gray-500 text-sm">Import your trade history from broker CSV exports</p>
      </div>

      {/* Broker selector */}
      <div className="bg-[#111116] border border-[#1a1a22] rounded-2xl p-6 mb-5">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-4">Select Broker Format</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BROKERS.map(b => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBroker(b.id)}
              className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all ${
                broker === b.id
                  ? 'border-emerald-500/50 bg-emerald-500/5 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                  : 'border-[#1a1a22] hover:border-[#2a2a35] hover:bg-white/[0.02]'
              }`}
            >
              <span className="text-2xl leading-none mt-0.5">{b.icon}</span>
              <div>
                <p className={`font-semibold text-sm ${broker === b.id ? 'text-emerald-400' : 'text-white'}`}>{b.name}</p>
                <p className="text-xs text-gray-500 mt-0.5">{b.desc}</p>
              </div>
              {broker === b.id && (
                <div className="ml-auto">
                  <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* File upload */}
      <div className="bg-[#111116] border border-[#1a1a22] rounded-2xl p-6 mb-5">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-4">Upload CSV File</h2>

        <div
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
            fileName
              ? 'border-emerald-500/40 bg-emerald-500/5'
              : 'border-[#2a2a35] hover:border-[#3a3a48] hover:bg-white/[0.01]'
          }`}
        >
          {fileName ? (
            <div>
              <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-emerald-400 font-medium">{fileName}</p>
              <p className="text-gray-500 text-sm mt-1">{csvText.split('\n').length - 1} rows detected · Click to replace</p>
            </div>
          ) : (
            <div>
              <div className="w-12 h-12 bg-[#1a1a22] rounded-xl flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-white font-medium">Drop CSV file here or click to browse</p>
              <p className="text-gray-500 text-sm mt-1">Supports .csv files from all major brokers</p>
            </div>
          )}
        </div>
        <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={handleFile} />

        {/* Instructions per broker */}
        {broker !== 'auto' && (
          <div className="mt-4 p-4 bg-[#0d0d10] border border-[#1a1a22] rounded-xl">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              {broker === 'ninjatrader' ? 'NinjaTrader Export Instructions' :
               broker === 'tradovate' ? 'Tradovate Export Instructions' :
               broker === 'topstep' ? 'Topstep / Apex Export Instructions' :
               'Generic CSV Format'}
            </p>
            <p className="text-xs text-gray-500 leading-relaxed">
              {broker === 'ninjatrader' &&
                'In NinjaTrader 8: Control Center → Account Performance → Trades tab → right-click → Export to CSV. Use the default column order.'}
              {broker === 'tradovate' &&
                'In Tradovate: Reports → Trade History → select date range → Export CSV.'}
              {broker === 'topstep' &&
                'In your funded account dashboard: Trades / History → Export CSV. Also supports Apex Trader Funding exports.'}
              {broker === 'generic' &&
                'Your CSV must have headers including: symbol/instrument, side/action/direction, qty/quantity, price/entry price, pnl/profit, date/timestamp.'}
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-950/50 border border-red-800/50 text-red-300 px-4 py-3 rounded-xl text-sm mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-950/50 border border-emerald-800/50 text-emerald-300 px-4 py-3 rounded-xl text-sm mb-4 flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          {success}
        </div>
      )}

      {/* Preview button */}
      {csvText && !preview && (
        <div className="flex justify-end mb-5">
          <button onClick={handlePreview} disabled={loading}
            className="btn-green disabled:opacity-50">
            {loading ? (
              <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg> Parsing...</>
            ) : (
              <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg> Preview Trades</>
            )}
          </button>
        </div>
      )}

      {/* Preview table */}
      {preview && (
        <div className="bg-[#111116] border border-[#1a1a22] rounded-2xl overflow-hidden mb-5">
          <div className="flex items-center justify-between p-5 border-b border-[#1a1a22]">
            <div>
              <h2 className="text-white font-bold">Preview — {preview.total} trades found</h2>
              <p className="text-gray-500 text-xs mt-0.5">
                Detected format: <span className="text-emerald-400 capitalize">{preview.broker}</span>
                {preview.total > 10 && ` · Showing first 10 of ${preview.total}`}
              </p>
            </div>
            <button onClick={() => setPreview(null)} className="text-gray-500 hover:text-gray-300">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#1a1a22]">
                  {['Date', 'Instrument', 'Dir', 'Entry', 'Exit', 'Qty', 'P&L', 'Commission'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.trades.map((t, i) => (
                  <tr key={i} className="border-b border-[#1a1a22]/50 hover:bg-white/[0.015] transition-colors">
                    <td className="px-4 py-3 text-gray-400 text-xs">{t.date}</td>
                    <td className="px-4 py-3 text-white font-semibold">{t.instrument}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${t.direction === 'Long' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                        {t.direction}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-300">{t.entry_price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-gray-300">{t.exit_price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-gray-400">{t.contracts}</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${t.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{t.commission ? `$${t.commission.toFixed(2)}` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-5 border-t border-[#1a1a22] flex items-center justify-between">
            <p className="text-gray-500 text-sm">
              Total P&L:{' '}
              <span className={`font-bold ${preview.trades.reduce((s, t) => s + t.pnl, 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {preview.trades.reduce((s, t) => s + t.pnl, 0) >= 0 ? '+' : ''}
                ${preview.trades.reduce((s, t) => s + t.pnl, 0).toFixed(2)}
              </span>
              {preview.total > 10 && ` (preview only)`}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setPreview(null)} className="btn-ghost text-sm">
                Cancel
              </button>
              <button onClick={handleImport} disabled={importing}
                className="btn-green text-sm disabled:opacity-50">
                {importing ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg> Importing...</>
                ) : (
                  <><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg> Import All {preview.total} Trades</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supported format info */}
      {!csvText && (
        <div className="bg-[#111116] border border-[#1a1a22] rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-4">Supported Columns</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { broker: 'NinjaTrader', cols: ['Trade #', 'Instrument', 'Market pos.', 'Quantity', 'Entry price', 'Exit price', 'Entry time', 'Exit time', 'Profit', 'Commission'] },
              { broker: 'Tradovate', cols: ['contractId / symbol', 'action / side', 'qty', 'avgPrice / fillPrice', 'profit / pnl', 'timestamp / date', 'commission / fees'] },
              { broker: 'Topstep / Apex', cols: ['symbol', 'side', 'quantity', 'entry price', 'exit price', 'realized pnl', 'date'] },
              { broker: 'Generic', cols: ['symbol / instrument', 'side / direction', 'qty / contracts', 'price / entry price', 'exit price', 'pnl / profit', 'date / timestamp'] },
            ].map(({ broker, cols }) => (
              <div key={broker} className="bg-[#0d0d10] border border-[#1a1a22] rounded-xl p-4">
                <p className="text-white font-semibold text-sm mb-2">{broker}</p>
                <div className="flex flex-wrap gap-1.5">
                  {cols.map(col => (
                    <span key={col} className="px-2 py-0.5 bg-[#1a1a22] text-gray-400 rounded text-xs">{col}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
