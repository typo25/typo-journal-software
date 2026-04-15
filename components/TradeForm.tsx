'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Trade, Rule } from '@/lib/db';

type TradeFormData = {
  instrument: string;
  direction: 'Long' | 'Short';
  entry_price: string;
  exit_price: string;
  stop_loss: string;
  contracts: string;
  tick_value: string;
  r_multiple: string;
  date: string;
  entry_time: string;
  exit_time: string;
  session: 'NY' | 'London' | 'Asia' | 'Other';
  strategy: string;
  notes: string;
  setup_tags: string;
  emotional_state: string;
  followed_plan: boolean;
  mistakes: string;
  screenshot_path: string;
  commission: string;
};

const TICK_VALUES: Record<string, number> = {
  ES: 12.5, MES: 1.25, NQ: 5, MNQ: 0.5,
  CL: 10, GC: 10, RTY: 5, MYM: 0.5, YM: 5,
};

const DEFAULT_FORM: TradeFormData = {
  instrument: 'ES',
  direction: 'Long',
  entry_price: '',
  exit_price: '',
  stop_loss: '',
  contracts: '1',
  tick_value: '12.5',
  r_multiple: '',
  date: new Date().toISOString().split('T')[0],
  entry_time: '',
  exit_time: '',
  session: 'NY',
  strategy: '',
  notes: '',
  setup_tags: '',
  emotional_state: '',
  followed_plan: false,
  mistakes: '',
  screenshot_path: '',
  commission: '',
};

type RuleCheck = { rule_id: number; followed: boolean };

type Props = {
  initialData?: Trade;
  mode: 'new' | 'edit';
  allRules?: Rule[];
  initialRuleChecks?: RuleCheck[];
};

export default function TradeForm({ initialData, mode, allRules = [], initialRuleChecks = [] }: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<TradeFormData>(() => {
    if (initialData) {
      return {
        instrument: initialData.instrument,
        direction: initialData.direction,
        entry_price: String(initialData.entry_price),
        exit_price: String(initialData.exit_price),
        stop_loss: initialData.stop_loss != null ? String(initialData.stop_loss) : '',
        contracts: String(initialData.contracts),
        tick_value: String(initialData.tick_value),
        r_multiple: initialData.r_multiple != null ? String(initialData.r_multiple) : '',
        date: initialData.date,
        entry_time: initialData.entry_time ?? '',
        exit_time: initialData.exit_time ?? '',
        session: initialData.session,
        strategy: initialData.strategy ?? '',
        notes: initialData.notes ?? '',
        setup_tags: initialData.setup_tags ?? '',
        emotional_state: initialData.emotional_state ?? '',
        followed_plan: Boolean(initialData.followed_plan),
        mistakes: initialData.mistakes ?? '',
        screenshot_path: initialData.screenshot_path ?? '',
        commission: initialData.commission != null ? String(initialData.commission) : '',
      };
    }
    return DEFAULT_FORM;
  });

  const [ruleChecks, setRuleChecks] = useState<RuleCheck[]>(() => {
    if (initialRuleChecks.length > 0) return initialRuleChecks;
    return allRules.filter(r => r.active).map(r => ({ rule_id: r.id, followed: false }));
  });

  const [previewPnl, setPreviewPnl] = useState<number | null>(null);
  const [previewR, setPreviewR] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (TICK_VALUES[form.instrument]) {
      setForm((prev) => ({ ...prev, tick_value: String(TICK_VALUES[form.instrument]) }));
    }
  }, [form.instrument]);

  useEffect(() => {
    const entry = parseFloat(form.entry_price);
    const exit = parseFloat(form.exit_price);
    const sl = parseFloat(form.stop_loss);
    const contracts = parseInt(form.contracts) || 1;
    const tickValue = parseFloat(form.tick_value) || 12.5;

    if (!isNaN(entry) && !isNaN(exit) && entry > 0 && exit > 0) {
      const dirMult = form.direction === 'Long' ? 1 : -1;
      const pnl = (exit - entry) * contracts * tickValue * dirMult;
      setPreviewPnl(pnl);

      if (!isNaN(sl) && sl > 0) {
        const risk = Math.abs(entry - sl);
        if (risk > 0) {
          const gain = form.direction === 'Long' ? exit - entry : entry - exit;
          setPreviewR(gain / risk);
        }
      } else {
        setPreviewR(null);
      }
    } else {
      setPreviewPnl(null);
      setPreviewR(null);
    }
  }, [form.entry_price, form.exit_price, form.stop_loss, form.contracts, form.tick_value, form.direction]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setForm((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleRuleCheck = (ruleId: number, followed: boolean) => {
    setRuleChecks((prev) =>
      prev.map((rc) => rc.rule_id === ruleId ? { ...rc, followed } : rc)
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/uploads', { method: 'POST', body: fd });
    const json = await res.json();
    if (json.path) setForm((prev) => ({ ...prev, screenshot_path: json.path }));
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      instrument: form.instrument,
      direction: form.direction,
      entry_price: parseFloat(form.entry_price),
      exit_price: parseFloat(form.exit_price),
      stop_loss: form.stop_loss ? parseFloat(form.stop_loss) : null,
      contracts: parseInt(form.contracts) || 1,
      tick_value: parseFloat(form.tick_value) || 12.5,
      r_multiple: form.r_multiple ? parseFloat(form.r_multiple) : null,
      date: form.date,
      entry_time: form.entry_time || null,
      exit_time: form.exit_time || null,
      session: form.session,
      strategy: form.strategy || null,
      notes: form.notes || null,
      setup_tags: form.setup_tags || null,
      emotional_state: form.emotional_state || null,
      followed_plan: form.followed_plan,
      mistakes: form.mistakes || null,
      screenshot_path: form.screenshot_path || null,
      commission: form.commission ? parseFloat(form.commission) : 0,
      rule_ids: ruleChecks,
    };

    try {
      const url = mode === 'edit' ? `/api/trades/${initialData!.id}` : '/api/trades';
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'Failed to save trade');
      }

      const trade = await res.json();
      router.push(`/journal/${trade.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setSubmitting(false);
    }
  };

  const pnlColor =
    previewPnl == null ? 'text-gray-400' :
    previewPnl > 0 ? 'text-green-400' :
    previewPnl < 0 ? 'text-red-400' : 'text-gray-400';

  const activeRules = allRules.filter(r => r.active);

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Live P&L Banner */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 flex items-center justify-between">
        <div className="space-y-0.5">
          <span className="text-gray-400 text-sm">Live P&L Preview</span>
          {previewR !== null && (
            <p className="text-xs text-gray-500">
              R: <span className={previewR >= 0 ? 'text-green-400' : 'text-red-400'}>{previewR.toFixed(2)}R</span>
            </p>
          )}
        </div>
        <span className={`text-2xl font-bold ${pnlColor}`}>
          {previewPnl == null ? '--' : `${previewPnl > 0 ? '+' : ''}$${previewPnl.toFixed(2)}`}
        </span>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Trade Details */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Trade Details</h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Date *</label>
            <input type="date" name="date" value={form.date} onChange={handleChange} required
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Instrument *</label>
            <input type="text" name="instrument" value={form.instrument} onChange={handleChange} required
              placeholder="ES, NQ, MNQ..." list="instruments"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
            <datalist id="instruments">
              {Object.keys(TICK_VALUES).map((k) => <option key={k} value={k} />)}
            </datalist>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Direction *</label>
            <select name="direction" value={form.direction} onChange={handleChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500">
              <option value="Long">Long</option>
              <option value="Short">Short</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Session</label>
            <select name="session" value={form.session} onChange={handleChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500">
              <option value="NY">NY</option>
              <option value="London">London</option>
              <option value="Asia">Asia</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Entry Time</label>
            <input type="time" name="entry_time" value={form.entry_time} onChange={handleChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Exit Time</label>
            <input type="time" name="exit_time" value={form.exit_time} onChange={handleChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Strategy</label>
            <input type="text" name="strategy" value={form.strategy} onChange={handleChange}
              placeholder="ICT Model, Scalp, Swing..."
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Entry Price *</label>
            <input type="number" name="entry_price" value={form.entry_price} onChange={handleChange}
              required step="0.01" placeholder="4500.00"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Stop Loss</label>
            <input type="number" name="stop_loss" value={form.stop_loss} onChange={handleChange}
              step="0.01" placeholder="4495.00"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Exit Price *</label>
            <input type="number" name="exit_price" value={form.exit_price} onChange={handleChange}
              required step="0.01" placeholder="4510.00"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Contracts</label>
            <input type="number" name="contracts" value={form.contracts} onChange={handleChange}
              min="1"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Tick Value ($)</label>
            <input type="number" name="tick_value" value={form.tick_value} onChange={handleChange}
              step="0.01" placeholder="12.5"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">R Multiple</label>
            <input type="number" name="r_multiple" value={form.r_multiple} onChange={handleChange}
              step="0.1" placeholder={previewR != null ? previewR.toFixed(2) : '2.5'}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
            {previewR !== null && !form.r_multiple && (
              <p className="text-xs text-gray-500 mt-1">Auto: {previewR.toFixed(2)}R</p>
            )}
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Commission ($)</label>
            <input type="number" name="commission" value={form.commission} onChange={handleChange}
              step="0.01" placeholder="0.00"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
          </div>
        </div>
      </div>

      {/* Psychology & Tags */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Psychology & Tags</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Setup Tags</label>
            <input type="text" name="setup_tags" value={form.setup_tags} onChange={handleChange}
              placeholder="FVG, BOS, Trend Follow"
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500" />
            <p className="text-xs text-gray-500 mt-1">Comma-separated</p>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Emotional State</label>
            <select name="emotional_state" value={form.emotional_state} onChange={handleChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500">
              <option value="">Select...</option>
              <option value="Calm">Calm</option>
              <option value="Focused">Focused</option>
              <option value="Anxious">Anxious</option>
              <option value="Overconfident">Overconfident</option>
              <option value="Distracted">Distracted</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input type="checkbox" id="followed_plan" name="followed_plan" checked={form.followed_plan}
            onChange={handleChange}
            className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-green-500 focus:ring-green-500" />
          <label htmlFor="followed_plan" className="text-sm text-gray-300">Followed trading plan</label>
        </div>
      </div>

      {/* Rules Checklist */}
      {activeRules.length > 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">Rule Adherence</h2>
          <div className="space-y-3">
            {activeRules.map((rule) => {
              const check = ruleChecks.find(rc => rc.rule_id === rule.id);
              const followed = check?.followed ?? false;
              return (
                <div key={rule.id} className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => handleRuleCheck(rule.id, !followed)}
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-colors ${
                      followed
                        ? 'bg-green-600 border-green-600'
                        : 'bg-transparent border-gray-600 hover:border-gray-400'
                    }`}
                  >
                    {followed && (
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                  <div>
                    <p className={`text-sm ${followed ? 'text-white' : 'text-gray-400'}`}>{rule.name}</p>
                    {rule.description && (
                      <p className="text-xs text-gray-500">{rule.description}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-gray-500 mt-3">
            {ruleChecks.filter(rc => rc.followed).length} / {activeRules.length} rules followed
          </p>
        </div>
      )}

      {/* Notes */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Notes</h2>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Trade Notes</label>
          <textarea name="notes" value={form.notes} onChange={handleChange} rows={4}
            placeholder="What was your reasoning? What did you see?"
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 resize-none" />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Mistakes</label>
          <textarea name="mistakes" value={form.mistakes} onChange={handleChange} rows={3}
            placeholder="What did you do wrong? What would you do differently?"
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 resize-none" />
        </div>
      </div>

      {/* Screenshot */}
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">Chart Screenshot</h2>
        {form.screenshot_path ? (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.screenshot_path} alt="Trade screenshot"
              className="max-w-full rounded-lg border border-gray-600" />
            <div className="flex gap-3">
              <button type="button" onClick={() => setForm((p) => ({ ...p, screenshot_path: '' }))}
                className="text-sm text-red-400 hover:text-red-300">Remove</button>
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="text-sm text-green-400 hover:text-green-300">Replace</button>
            </div>
          </div>
        ) : (
          <div onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-600 hover:border-gray-500 rounded-xl p-8 text-center cursor-pointer transition-colors">
            <svg className="w-8 h-8 text-gray-500 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-400 text-sm">{uploading ? 'Uploading...' : 'Click to upload trade screenshot'}</p>
            <p className="text-gray-500 text-xs mt-1">PNG, JPG, GIF, WebP</p>
          </div>
        )}
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
      </div>

      <div className="flex items-center justify-between">
        <button type="button" onClick={() => router.back()}
          className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors">
          Cancel
        </button>
        <button type="submit" disabled={submitting}
          className="px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
          {submitting ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving...
            </>
          ) : mode === 'edit' ? 'Save Changes' : 'Log Trade'}
        </button>
      </div>
    </form>
  );
}
