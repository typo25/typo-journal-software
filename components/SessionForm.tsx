'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Session } from '@/lib/db';

type Props = {
  mode: 'new' | 'edit';
  initialData?: Session;
  onSaved?: () => void;
};

export default function SessionForm({ mode, initialData, onSaved }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({
    date: initialData?.date ?? new Date().toISOString().split('T')[0],
    pre_market_notes: initialData?.pre_market_notes ?? '',
    post_market_notes: initialData?.post_market_notes ?? '',
    market_conditions: initialData?.market_conditions ?? '',
    mental_state: initialData?.mental_state ?? '',
    followed_routine: initialData?.followed_routine ? true : false,
    grade: initialData?.grade ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setForm((p) => ({ ...p, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setForm((p) => ({ ...p, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    const url = mode === 'edit' ? `/api/sessions/${initialData!.id}` : '/api/sessions';
    const method = mode === 'edit' ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          mental_state: form.mental_state || null,
          grade: form.grade || null,
        }),
      });

      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'Failed to save session');
      }

      const session = await res.json();
      if (onSaved) {
        onSaved();
      } else {
        router.push(`/sessions/${session.id}`);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-semibold text-white mb-2">Session Details</h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Date *</label>
            <input
              type="date"
              name="date"
              value={form.date}
              onChange={handleChange}
              required
              disabled={mode === 'edit'}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Mental State</label>
            <select
              name="mental_state"
              value={form.mental_state}
              onChange={handleChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
            >
              <option value="">Select...</option>
              <option value="Excellent">Excellent</option>
              <option value="Good">Good</option>
              <option value="Neutral">Neutral</option>
              <option value="Poor">Poor</option>
              <option value="Terrible">Terrible</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Session Grade</label>
            <select
              name="grade"
              value={form.grade}
              onChange={handleChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500"
            >
              <option value="">Select...</option>
              <option value="A">A — Excellent</option>
              <option value="B">B — Good</option>
              <option value="C">C — Average</option>
              <option value="D">D — Poor</option>
              <option value="F">F — Failed</option>
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="followed_routine"
                checked={form.followed_routine}
                onChange={handleChange}
                className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-green-500"
              />
              <span className="text-sm text-gray-300">Followed routine</span>
            </label>
          </div>
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-semibold text-white mb-2">Journal Notes</h2>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Pre-Market Notes / Bias</label>
          <textarea
            name="pre_market_notes"
            value={form.pre_market_notes}
            onChange={handleChange}
            rows={4}
            placeholder="What is your bias for today? Key levels? News events?"
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Market Conditions</label>
          <textarea
            name="market_conditions"
            value={form.market_conditions}
            onChange={handleChange}
            rows={3}
            placeholder="Trending, ranging, choppy? High/low volatility?"
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Post-Market Review</label>
          <textarea
            name="post_market_notes"
            value={form.post_market_notes}
            onChange={handleChange}
            rows={4}
            placeholder="How did the session go? What did you do well? What needs work?"
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 resize-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Log Session'}
        </button>
      </div>
    </form>
  );
}
