import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

type ParsedTrade = {
  instrument: string;
  direction: 'Long' | 'Short';
  entry_price: number;
  exit_price: number;
  contracts: number;
  tick_value: number;
  pnl: number;
  date: string;
  entry_time?: string;
  exit_time?: string;
  session: string;
  status: 'Win' | 'Loss' | 'Breakeven';
  commission?: number;
  strategy?: string;
};

function getTickValue(symbol: string): number {
  const s = symbol.toUpperCase().replace(/\s+/g, '').replace(/\d+$/, '');
  const map: Record<string, number> = {
    ES: 12.5, MES: 1.25, NQ: 5, MNQ: 0.5,
    YM: 5, MYM: 0.5, RTY: 5, CL: 10, GC: 10,
  };
  for (const [k, v] of Object.entries(map)) {
    if (s.startsWith(k)) return v;
  }
  return 1;
}

function detectSession(timeStr?: string): 'NY' | 'London' | 'Asia' | 'Other' {
  if (!timeStr) return 'NY';
  const h = parseInt(timeStr.split(':')[0]);
  if (h >= 9 && h < 17) return 'NY';
  if (h >= 3 && h < 9) return 'London';
  if (h >= 20 || h < 3) return 'Asia';
  return 'Other';
}

function pnlStatus(pnl: number): 'Win' | 'Loss' | 'Breakeven' {
  if (pnl > 0) return 'Win';
  if (pnl < 0) return 'Loss';
  return 'Breakeven';
}

function parseDate(raw: string): string {
  // Try ISO
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  // M/D/YYYY or MM/DD/YYYY
  const mdy = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (mdy) return `${mdy[3]}-${mdy[1].padStart(2, '0')}-${mdy[2].padStart(2, '0')}`;
  // D/M/YYYY (European)
  const dmy = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return raw.slice(0, 10);
}

function parseTime(raw: string): string {
  const match = raw.match(/(\d{1,2}:\d{2}(:\d{2})?)\s*(AM|PM)?/i);
  if (!match) return '';
  let [h, m] = match[1].split(':').map(Number);
  const ampm = match[3]?.toUpperCase();
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ─── NinjaTrader ─────────────────────────────────────────────────────────────
// Columns: Trade #, Instrument, Account, Market pos., Quantity, Entry price, Exit price,
//          Entry time, Exit time, Entry name, Exit name, Profit, Cum. profit, Commission, MAE, MFE, ETD
function parseNinjaTrader(rows: string[][]): ParsedTrade[] {
  const trades: ParsedTrade[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < 12) continue;
    const instrument = (r[1] || '').trim().replace(/\s+\d+$/, '').toUpperCase();
    const dirRaw = (r[3] || '').trim().toLowerCase();
    const direction: 'Long' | 'Short' = dirRaw.includes('long') ? 'Long' : 'Short';
    const contracts = parseInt(r[4]) || 1;
    const entry_price = parseFloat(r[5]);
    const exit_price = parseFloat(r[6]);
    const entryDateTime = (r[7] || '').trim();
    const exitDateTime = (r[8] || '').trim();
    const pnl = parseFloat((r[11] || '0').replace(/[,$]/g, ''));
    const commission = parseFloat((r[13] || '0').replace(/[,$]/g, '')) || 0;

    if (!instrument || isNaN(entry_price) || isNaN(exit_price)) continue;

    const date = parseDate(entryDateTime);
    const entry_time = parseTime(entryDateTime);
    const exit_time = parseTime(exitDateTime);
    const tick_value = getTickValue(instrument);

    trades.push({
      instrument,
      direction,
      entry_price,
      exit_price,
      contracts,
      tick_value,
      pnl,
      date,
      entry_time,
      exit_time,
      session: detectSession(entry_time),
      status: pnlStatus(pnl),
      commission,
    });
  }
  return trades;
}

// ─── Tradovate ───────────────────────────────────────────────────────────────
// Columns vary but typically: id, accountId, contractId, timestamp, action, qty, price, profit
function parseTradovate(headers: string[], rows: string[][]): ParsedTrade[] {
  const h = headers.map(x => x.trim().toLowerCase());
  const idx = (names: string[]) => names.map(n => h.findIndex(x => x.includes(n))).find(i => i >= 0) ?? -1;

  const symIdx = idx(['contract', 'symbol', 'instrument']);
  const sideIdx = idx(['side', 'action', 'direction', 'type']);
  const qtyIdx = idx(['qty', 'quantity', 'contracts']);
  const entryIdx = idx(['entry price', 'entryprice', 'avg price', 'avgprice', 'fill price', 'price']);
  const exitIdx = idx(['exit price', 'exitprice']);
  const pnlIdx = idx(['profit', 'pnl', 'realized', 'net p&l', 'net pnl']);
  const dateIdx = idx(['date', 'time', 'timestamp', 'trade date', 'tradedate']);
  const commIdx = idx(['comm', 'fee', 'commission']);

  const trades: ParsedTrade[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < 3) continue;
    const instrument = symIdx >= 0 ? r[symIdx]?.trim().replace(/\s+\d+$/, '').toUpperCase() : '';
    if (!instrument) continue;

    const sideRaw = (sideIdx >= 0 ? r[sideIdx] : '').toLowerCase();
    const direction: 'Long' | 'Short' = sideRaw.includes('buy') || sideRaw.includes('long') ? 'Long' : 'Short';
    const contracts = qtyIdx >= 0 ? (parseInt(r[qtyIdx]) || 1) : 1;
    const entry_price = entryIdx >= 0 ? parseFloat(r[entryIdx]) : NaN;
    const exit_price = exitIdx >= 0 ? parseFloat(r[exitIdx]) : entry_price;
    const pnl = pnlIdx >= 0 ? parseFloat((r[pnlIdx] || '0').replace(/[,$]/g, '')) : 0;
    const commission = commIdx >= 0 ? parseFloat((r[commIdx] || '0').replace(/[,$]/g, '')) || 0 : 0;
    const dateRaw = dateIdx >= 0 ? r[dateIdx] : '';
    const date = parseDate(dateRaw);
    const entry_time = parseTime(dateRaw);

    if (isNaN(entry_price)) continue;

    trades.push({
      instrument,
      direction,
      entry_price,
      exit_price: isNaN(exit_price) ? entry_price : exit_price,
      contracts,
      tick_value: getTickValue(instrument),
      pnl,
      date,
      entry_time,
      session: detectSession(entry_time),
      status: pnlStatus(pnl),
      commission,
    });
  }
  return trades;
}

// ─── Topstep / Apex / generic ────────────────────────────────────────────────
function parseGeneric(headers: string[], rows: string[][]): ParsedTrade[] {
  return parseTradovate(headers, rows); // same flexible logic
}

function parseCSV(text: string): string[][] {
  const results: string[][] = [];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const row: string[] = [];
    let inQuote = false;
    let cell = '';
    for (const ch of line) {
      if (ch === '"') { inQuote = !inQuote; }
      else if (ch === ',' && !inQuote) { row.push(cell.trim()); cell = ''; }
      else cell += ch;
    }
    row.push(cell.trim());
    results.push(row);
  }
  return results;
}

function detectBroker(headers: string[]): string {
  const h = headers.join(' ').toLowerCase();
  if (h.includes('entry name') || h.includes('exit name') || h.includes('cum. profit') || h.includes('cum. net profit')) return 'ninjatrader';
  if (h.includes('tradeid') || h.includes('accountid') || h.includes('contractid')) return 'tradovate';
  if (h.includes('topstep') || h.includes('funded account')) return 'topstep';
  return 'generic';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { csv, broker: forcedBroker, preview } = body;

    if (!csv) return NextResponse.json({ error: 'No CSV content' }, { status: 400 });

    const rows = parseCSV(csv);
    if (rows.length < 2) return NextResponse.json({ error: 'CSV has no data rows' }, { status: 400 });

    const headers = rows[0];
    const dataRows = rows.slice(1).filter(r => r.some(c => c.trim()));

    const broker = forcedBroker || detectBroker(headers);
    let parsed: ParsedTrade[] = [];

    if (broker === 'ninjatrader') {
      parsed = parseNinjaTrader(rows); // includes header row
    } else {
      parsed = parseTradovate(headers, dataRows);
    }

    if (parsed.length === 0) {
      return NextResponse.json({ error: 'Could not parse any trades from this CSV. Try selecting your broker format manually.' }, { status: 422 });
    }

    if (preview) {
      return NextResponse.json({ trades: parsed.slice(0, 10), total: parsed.length, broker });
    }

    // Insert trades
    const stmt = db.prepare(`
      INSERT INTO trades (
        instrument, direction, entry_price, exit_price, contracts, tick_value,
        pnl, date, entry_time, exit_time, session, status, commission
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertMany = db.transaction((trades: ParsedTrade[]) => {
      for (const t of trades) {
        stmt.run(
          t.instrument, t.direction, t.entry_price, t.exit_price,
          t.contracts, t.tick_value, t.pnl, t.date,
          t.entry_time ?? null, t.exit_time ?? null,
          t.session, t.status, t.commission ?? 0
        );
      }
    });

    insertMany(parsed);

    return NextResponse.json({ imported: parsed.length, broker });
  } catch (err) {
    console.error('Import error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
