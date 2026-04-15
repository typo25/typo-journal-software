import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { Rule } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const body = await req.json();
  const { name, description, category, active } = body;

  db.prepare(
    'UPDATE rules SET name = ?, description = ?, category = ?, active = ? WHERE id = ?'
  ).run(name, description || null, category || 'General', active ? 1 : 0, params.id);

  const rule = db.prepare('SELECT * FROM rules WHERE id = ?').get(params.id) as Rule;
  return NextResponse.json(rule);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  db.prepare('DELETE FROM rules WHERE id = ?').run(params.id);
  return NextResponse.json({ ok: true });
}
