import { notFound } from 'next/navigation';
import db from '@/lib/db';
import { Session, Trade } from '@/lib/db';
import SessionDetailClient from './SessionDetailClient';

export default function SessionDetailPage({ params }: { params: { id: string } }) {
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(params.id) as Session | undefined;
  if (!session) notFound();

  const trades = db.prepare(
    'SELECT * FROM trades WHERE date = ? ORDER BY entry_time, created_at'
  ).all(session.date) as Trade[];

  return <SessionDetailClient session={session} trades={trades} />;
}
