'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Rule } from '@/lib/db';

type Stats = { id: number; total_trades: number; followed_count: number };

type Props = {
  rules: Rule[];
  statsMap: Record<number, Stats>;
};

const CATEGORIES = ['General', 'Risk Management', 'Entry', 'Exit', 'Psychology', 'Pre-Market'];

export default function RulesClient({ rules: initialRules, statsMap }: Props) {
  const router = useRouter();
  const [rules, setRules] = useState(initialRules);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', category: 'General' });
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const rule = await res.json();
    setRules((prev) => [...prev, rule]);
    setForm({ name: '', description: '', category: 'General' });
    setShowForm(false);
    setSaving(false);
    router.refresh();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this rule?')) return;
    await fetch(`/api/rules/${id}`, { method: 'DELETE' });
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleToggleActive = async (rule: Rule) => {
    const res = await fetch(`/api/rules/${rule.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...rule, active: rule.active ? 0 : 1 }),
    });
    const updated = await res.json();
    setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const grouped = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = rules.filter((r) => r.category === cat);
    return acc;
  }, {} as Record<string, Rule[]>);

  const otherRules = rules.filter((r) => !CATEGORIES.includes(r.category));
  if (otherRules.length) grouped['Other'] = otherRules;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Trading Rules</h1>
          <p className="text-gray-400 text-sm mt-1">
            Define your rules and track adherence across every trade
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Rule
        </button>
      </div>

      {/* Summary stats */}
      {rules.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-white">{rules.length}</p>
            <p className="text-xs text-gray-400 mt-1">Total Rules</p>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400">{rules.filter(r => r.active).length}</p>
            <p className="text-xs text-gray-400 mt-1">Active</p>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
            {(() => {
              const totals = rules.reduce((acc, r) => {
                const s = statsMap[r.id];
                if (s && s.total_trades > 0) {
                  acc.followed += s.followed_count;
                  acc.total += s.total_trades;
                }
                return acc;
              }, { followed: 0, total: 0 });
              const pct = totals.total > 0 ? (totals.followed / totals.total * 100).toFixed(0) : '--';
              return (
                <>
                  <p className={`text-2xl font-bold ${totals.total > 0 ? 'text-green-400' : 'text-gray-400'}`}>
                    {pct}{totals.total > 0 ? '%' : ''}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Overall Adherence</p>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Add Rule Form */}
      {showForm && (
        <div className="bg-gray-800 border border-green-600 rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">New Rule</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Rule Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  required
                  placeholder="e.g. Never risk more than 1%"
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
                >
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Optional details about this rule"
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
              >
                {saving ? 'Saving...' : 'Save Rule'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {rules.length === 0 && !showForm ? (
        <div className="text-center py-16 bg-gray-800 border border-gray-700 rounded-xl">
          <div className="w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <p className="text-white font-medium mb-1">No rules yet</p>
          <p className="text-gray-400 text-sm">Define your trading rules to track adherence on every trade.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([category, catRules]) => {
            if (catRules.length === 0) return null;
            return (
              <div key={category}>
                <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                  {category}
                </h2>
                <div className="space-y-2">
                  {catRules.map((rule) => {
                    const s = statsMap[rule.id];
                    const adherence = s && s.total_trades > 0
                      ? Math.round((s.followed_count / s.total_trades) * 100)
                      : null;

                    return (
                      <div
                        key={rule.id}
                        className={`bg-gray-800 border rounded-xl p-4 flex items-center gap-4 transition-opacity ${!rule.active ? 'opacity-50' : 'border-gray-700'}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-white font-medium text-sm">{rule.name}</p>
                            {!rule.active && (
                              <span className="px-1.5 py-0.5 bg-gray-700 text-gray-400 rounded text-xs">Inactive</span>
                            )}
                          </div>
                          {rule.description && (
                            <p className="text-gray-400 text-xs mt-0.5">{rule.description}</p>
                          )}
                        </div>

                        {/* Adherence bar */}
                        <div className="w-32 hidden sm:block">
                          {adherence !== null ? (
                            <div>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-gray-400">{s.total_trades} trades</span>
                                <span className={adherence >= 80 ? 'text-green-400' : adherence >= 50 ? 'text-yellow-400' : 'text-red-400'}>
                                  {adherence}%
                                </span>
                              </div>
                              <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${adherence >= 80 ? 'bg-green-500' : adherence >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                  style={{ width: `${adherence}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-gray-500 text-right">No data</p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleToggleActive(rule)}
                            className="text-xs text-gray-400 hover:text-gray-200 px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                          >
                            {rule.active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => handleDelete(rule.id)}
                            className="text-red-400 hover:text-red-300 p-1"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
