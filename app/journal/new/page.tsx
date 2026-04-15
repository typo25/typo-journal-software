import db from '@/lib/db';
import { Rule } from '@/lib/db';
import TradeForm from '@/components/TradeForm';

export default function NewTradePage() {
  const allRules = db.prepare('SELECT * FROM rules WHERE active = 1 ORDER BY category, name').all() as Rule[];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Log New Trade</h1>
        <p className="text-gray-400 text-sm mt-1">Record your trade details</p>
      </div>
      <TradeForm mode="new" allRules={allRules} />
    </div>
  );
}
