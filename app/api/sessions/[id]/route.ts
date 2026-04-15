import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { Session } from '@/lib/db';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(params.id) as Session | undefined;
  if (!session) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(session);
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();
  const { pre_market_notes, post_market_notes, market_conditions, mental_state, followed_routine, grade } = body;

  db.prepare(
    `UPDATE sessions SET pre_market_notes = ?, post_market_notes = ?, market_conditions = ?,
     mental_state = ?, followed_routine = ?, grade = ? WHERE id = ?`
  ).run(pre_market_notes || null, post_market_notes || null, market_conditions || null,
    mental_state || null, followed_routine ? 1 : 0, grade || null, params.id);

  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(params.id) as Session;
  return NextResponse.json(session);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  db.prepare('DELETE FROM sessions WHERE id = ?').run(params.id);
  return NextResponse.json({ ok: true });
}
