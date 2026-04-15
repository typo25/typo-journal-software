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

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const trade = db.prepare('SELECT * FROM trades WHERE id = ?').get(params.id);
    if (!trade) return NextResponse.json({ error: 'Trade not found' }, { status: 404 });

    const ruleResults = db.prepare(`
      SELECT r.*, tr.followed FROM rules r
      JOIN trade_rules tr ON r.id = tr.rule_id
      WHERE tr.trade_id = ?
    `).all(params.id);

    return NextResponse.json({ ...trade as object, rules: ruleResults });
  } catch (error) {
    console.error('GET /api/trades/[id] error:', error);
    return NextResponse.json({ error: 'Failed to fetch trade' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const existing = db.prepare('SELECT * FROM trades WHERE id = ?').get(params.id);
    if (!existing) return NextResponse.json({ error: 'Trade not found' }, { status: 404 });

    const body = await request.json();
    const {
      instrument, direction, entry_price, exit_price, stop_loss,
      contracts, tick_value, r_multiple, date,
      entry_time, exit_time, session, strategy,
      notes, setup_tags, emotional_state, followed_plan, mistakes,
      screenshot_path, commission = 0, rule_ids = [],
    } = body;

    const pnl = computePnl(entry_price, exit_price, contracts, tick_value, direction);
    const status = computeStatus(pnl);

    let rMultiple = r_multiple ?? null;
    if (rMultiple == null && stop_loss != null) {
      const risk = Math.abs(entry_price - stop_loss);
      if (risk > 0) {
        const gain = (direction === 'Long' ? exit_price - entry_price : entry_price - exit_price);
        rMultiple = gain / risk;
      }
    }

    db.prepare(`
      UPDATE trades SET
        instrument = ?, direction = ?, entry_price = ?, exit_price = ?, stop_loss = ?,
        contracts = ?, tick_value = ?, pnl = ?, r_multiple = ?, date = ?,
        entry_time = ?, exit_time = ?, session = ?, status = ?, strategy = ?,
        notes = ?, setup_tags = ?, emotional_state = ?, followed_plan = ?,
        mistakes = ?, screenshot_path = ?, commission = ?
      WHERE id = ?
    `).run(
      instrument, direction, entry_price, exit_price, stop_loss ?? null,
      contracts, tick_value, pnl, rMultiple, date,
      entry_time ?? null, exit_time ?? null, session, status, strategy ?? null,
      notes ?? null, setup_tags ?? null, emotional_state ?? null,
      followed_plan ? 1 : 0, mistakes ?? null, screenshot_path ?? null,
      commission ?? 0, params.id
    );

    // Update rule associations
    db.prepare('DELETE FROM trade_rules WHERE trade_id = ?').run(params.id);
    if (rule_ids && rule_ids.length > 0) {
      const insertRule = db.prepare(
        'INSERT INTO trade_rules (trade_id, rule_id, followed) VALUES (?, ?, ?)'
      );
      for (const { rule_id, followed } of rule_ids) {
        insertRule.run(params.id, rule_id, followed ? 1 : 0);
      }
    }

    const trade = db.prepare('SELECT * FROM trades WHERE id = ?').get(params.id);
    return NextResponse.json(trade);
  } catch (error) {
    console.error('PUT /api/trades/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update trade' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const existing = db.prepare('SELECT * FROM trades WHERE id = ?').get(params.id);
    if (!existing) return NextResponse.json({ error: 'Trade not found' }, { status: 404 });

    db.prepare('DELETE FROM trades WHERE id = ?').run(params.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/trades/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete trade' }, { status: 500 });
  }
}
