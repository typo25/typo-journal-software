import { notFound } from 'next/navigation';
import db, { Trade } from '@/lib/db';
import TradeDetailClient from './TradeDetailClient';

export default function TradePage({ params }: { params: { id: string } }) {
  const trade = db.prepare('SELECT * FROM trades WHERE id = ?').get(params.id) as Trade | undefined;

  if (!trade) {
    notFound();
  }

  return <TradeDetailClient trade={trade} />;
}
