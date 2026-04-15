import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

function computePnl(
  entryPrice: number,
  exitPrice: number,
  contracts: number,
  tickValue: number,
  direction: 'Long' | 'Short'
): number {
  const directionMultiplier = direction === 'Long' ? 1 : -1;
  return (exitPrice - entryPrice) * contracts * tickValue * directionMultiplier;
}

function computeStatus(pnl: number): 'Win' | 'Loss' | 'Breakeven' {
  if (pnl > 0) return 'Win';
  if (pnl < 0) return 'Loss';
  return 'Breakeven';
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const instrument = searchParams.get('instrument');
    const direction = searchParams.get('direction');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const tag = searchParams.get('tag');
    const strategy = searchParams.get('strategy');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const offset = (page - 1) * pageSize;

    let query = 'SELECT * FROM trades WHERE 1=1';
    const params: (string | number)[] = [];

    if (instrument) { query += ' AND instrument = ?'; params.push(instrument); }
    if (direction) { query += ' AND direction = ?'; params.push(direction); }
    if (dateFrom) { query += ' AND date >= ?'; params.push(dateFrom); }
    if (dateTo) { query += ' AND date <= ?'; params.push(dateTo); }
    if (tag) { query += ' AND setup_tags LIKE ?'; params.push(`%${tag}%`); }
    if (strategy) { query += ' AND strategy = ?'; params.push(strategy); }

    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as count');
    const countResult = db.prepare(countQuery).get(...params) as { count: number };

    query += ' ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, offset);

    const trades = db.prepare(query).all(...params);

    return NextResponse.json({
      trades,
      total: countResult.count,
      page,
      pageSize,
      totalPages: Math.ceil(countResult.count / pageSize),
    });
  } catch (error) {
    console.error('GET /api/trades error:', error);
    return NextResponse.json({ error: 'Failed to fetch trades' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      instrument, direction, entry_price, exit_price, stop_loss,
      contracts, tick_value = 12.5, r_multiple, date,
      entry_time, exit_time, session = 'NY', strategy,
      notes, setup_tags, emotional_state, followed_plan = false,
      mistakes, screenshot_path, commission = 0,
      rule_ids = [],
    } = body;

    if (!instrument || !direction || entry_price == null || exit_price == null || !date) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const pnl = computePnl(entry_price, exit_price, contracts || 1, tick_value, direction);
    const status = computeStatus(pnl);

    // Auto-compute R if stop_loss provided but r_multiple not given
    let rMultiple = r_multiple ?? null;
    if (rMultiple == null && stop_loss != null) {
      const risk = Math.abs(entry_price - stop_loss);
      if (risk > 0) {
        const gain = (direction === 'Long' ? exit_price - entry_price : entry_price - exit_price);
        rMultiple = gain / risk;
      }
    }

    const result = db.prepare(`
      INSERT INTO trades (
        instrument, direction, entry_price, exit_price, stop_loss, contracts, tick_value,
        pnl, r_multiple, date, entry_time, exit_time, session, status, strategy,
        notes, setup_tags, emotional_state, followed_plan, mistakes, screenshot_path, commission
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      instrument, direction, entry_price, exit_price, stop_loss ?? null,
      contracts || 1, tick_value, pnl, rMultiple, date,
      entry_time ?? null, exit_time ?? null, session, status, strategy ?? null,
      notes ?? null, setup_tags ?? null, emotional_state ?? null,
      followed_plan ? 1 : 0, mistakes ?? null, screenshot_path ?? null, commission ?? 0
    );

    const tradeId = result.lastInsertRowid;

    // Save rule associations
    if (rule_ids && rule_ids.length > 0) {
      const insertRule = db.prepare(
        'INSERT OR REPLACE INTO trade_rules (trade_id, rule_id, followed) VALUES (?, ?, ?)'
      );
      for (const { rule_id, followed } of rule_ids) {
        insertRule.run(tradeId, rule_id, followed ? 1 : 0);
      }
    }

    const trade = db.prepare('SELECT * FROM trades WHERE id = ?').get(tradeId);
    return NextResponse.json(trade, { status: 201 });
  } catch (error) {
    console.error('POST /api/trades error:', error);
    return NextResponse.json({ error: 'Failed to create trade' }, { status: 500 });
  }
}
