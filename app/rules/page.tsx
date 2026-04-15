import db from '@/lib/db';
import { Rule } from '@/lib/db';
import RulesClient from './RulesClient';

export default function RulesPage() {
  const rules = db.prepare('SELECT * FROM rules ORDER BY category, name').all() as Rule[];

  // Per-rule adherence stats
  const stats = db.prepare(`
    SELECT
      r.id,
      COUNT(tr.trade_id) as total_trades,
      SUM(CASE WHEN tr.followed = 1 THEN 1 ELSE 0 END) as followed_count
    FROM rules r
    LEFT JOIN trade_rules tr ON r.id = tr.rule_id
    GROUP BY r.id
  `).all() as { id: number; total_trades: number; followed_count: number }[];

  const statsMap = Object.fromEntries(stats.map(s => [s.id, s]));

  return <RulesClient rules={rules} statsMap={statsMap} />;
}
