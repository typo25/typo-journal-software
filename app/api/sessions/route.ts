import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { Session } from '@/lib/db';

export async function GET() {
  const sessions = db.prepare('SELECT * FROM sessions ORDER BY date DESC').all() as Session[];
  return NextResponse.json(sessions);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { date, pre_market_notes, post_market_notes, market_conditions, mental_state, followed_routine, grade } = body;

  if (!date) return NextResponse.json({ error: 'Date is required' }, { status: 400 });

  const existing = db.prepare('SELECT id FROM sessions WHERE date = ?').get(date);
  if (existing) {
    return NextResponse.json({ error: 'A session for this date already exists' }, { status: 409 });
  }

  const result = db.prepare(
    `INSERT INTO sessions (date, pre_market_notes, post_market_notes, market_conditions, mental_state, followed_routine, grade)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(date, pre_market_notes || null, post_market_notes || null, market_conditions || null,
    mental_state || null, followed_routine ? 1 : 0, grade || null);

  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(result.lastInsertRowid) as Session;
  return NextResponse.json(session, { status: 201 });
}
