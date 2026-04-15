import db from '@/lib/db';
import CalendarClient from './CalendarClient';

export default function CalendarPage() {
  // Fetch all daily aggregates
  const dailyStats = db.prepare(`
    SELECT
      date,
      COUNT(*) as trade_count,
      SUM(pnl) as total_pnl,
      SUM(CASE WHEN status = 'Win' THEN 1 ELSE 0 END) as wins,
      SUM(CASE WHEN status = 'Loss' THEN 1 ELSE 0 END) as losses
    FROM trades
    GROUP BY date
    ORDER BY date ASC
  `).all() as {
    date: string;
    trade_count: number;
    total_pnl: number;
    wins: number;
    losses: number;
  }[];

  const statsMap = Object.fromEntries(dailyStats.map(s => [s.date, s]));

  // Get date range from trades
  const allDates = dailyStats.map(s => s.date);
  const earliest = allDates[0] ?? null;
  const latest = allDates[allDates.length - 1] ?? null;

  return <CalendarClient statsMap={statsMap} earliest={earliest} latest={latest} />;
}
