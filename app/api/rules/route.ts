import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { Rule } from '@/lib/db';

export async function GET() {
  const rules = db.prepare('SELECT * FROM rules ORDER BY category, name').all() as Rule[];
  return NextResponse.json(rules);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { name, description, category } = body;

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  }

  const result = db.prepare(
    'INSERT INTO rules (name, description, category) VALUES (?, ?, ?)'
  ).run(name.trim(), description || null, category || 'General');

  const rule = db.prepare('SELECT * FROM rules WHERE id = ?').get(result.lastInsertRowid) as Rule;
  return NextResponse.json(rule, { status: 201 });
}
