import db from '@/lib/db';
import DashboardClient from './DashboardClient';
import { Trade, Rule } from '@/lib/db';

export default function DashboardPage() {
  const trades = db.prepare('SELECT * FROM trades ORDER BY date ASC, created_at ASC').all() as Trade[];
  const rules = db.prepare('SELECT * FROM rules WHERE active = 1').all() as Rule[];

  const ruleStats = db.prepare(`
    SELECT
      r.id, r.name, r.category,
      COUNT(tr.trade_id) as total_trades,
      SUM(CASE WHEN tr.followed = 1 THEN 1 ELSE 0 END) as followed_count
    FROM rules r
    LEFT JOIN trade_rules tr ON r.id = tr.rule_id
    WHERE r.active = 1
    GROUP BY r.id
  `).all() as { id: number; name: string; category: string; total_trades: number; followed_count: number }[];

  return <DashboardClient trades={trades} rules={rules} ruleStats={ruleStats} />;
}
