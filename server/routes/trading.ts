import { Hono } from 'hono';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const app = new Hono();

interface TradingStatus {
  balance: number;
  target: number;
  progress: number;
  lastAction: string;
  lastUpdate: string;
}

function parseBalanceFromStrategy(content: string): number {
  // Look for "Current Account" or balance patterns
  const accountMatch = content.match(/\*\*Current Account\*\*[:\s]*\$?([\d,]+\.?\d*)/i);
  if (accountMatch) {
    return parseFloat(accountMatch[1].replace(',', ''));
  }
  
  // Look for "Account Value" pattern
  const valueMatch = content.match(/Account Value\s*\|\s*\$?([\d,]+\.?\d*)/i);
  if (valueMatch) {
    return parseFloat(valueMatch[1].replace(',', ''));
  }

  // Look for "Current status:" pattern like "$56.42 / $100"
  const statusMatch = content.match(/\$([\d,]+\.?\d*)\s*\/\s*\$[\d,]+/);
  if (statusMatch) {
    return parseFloat(statusMatch[1].replace(',', ''));
  }

  return 0;
}

function parseLastAction(content: string): string {
  // Look for "Action taken:" or "Decision:" patterns
  const actionMatch = content.match(/\*\*Action taken:\*\*\s*(.+?)(?:\n|$)/i);
  if (actionMatch) {
    return actionMatch[1].trim();
  }

  const decisionMatch = content.match(/\*\*Decision:\*\*\s*(.+?)(?:\n|$)/i);
  if (decisionMatch) {
    return decisionMatch[1].trim();
  }

  // Look for "Current Positions" section to infer action
  if (content.includes('ACTIVE POSITIONS') || content.includes('Current Positions')) {
    return 'Holding positions';
  }

  return 'No recent action';
}

function extractDateFromFilename(filename: string): string {
  const dateMatch = filename.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (dateMatch) {
    return `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
  }
  return new Date().toISOString().split('T')[0];
}

app.get('/', async (c) => {
  try {
    const workspaceDir = process.env.WORKSPACE_DIR || '/home/openclaw/.openclaw/workspace';
    
    // Read strategy.md
    const strategyPath = join(workspaceDir, 'trading', 'strategy.md');
    let strategyContent = '';
    try {
      strategyContent = readFileSync(strategyPath, 'utf-8');
    } catch (e) {
      console.log('[trading] strategy.md not found');
    }

    // Read auto_trader_latest.md
    const latestPath = join(workspaceDir, 'trading', 'auto_trader_latest.md');
    let latestContent = '';
    let lastUpdate = new Date().toISOString();
    try {
      latestContent = readFileSync(latestPath, 'utf-8');
      // Try to extract date from the file content
      const dateMatch = latestContent.match(/(\d{4}-\d{2}-\d{2})/);
      if (dateMatch) {
        lastUpdate = dateMatch[0];
      }
    } catch (e) {
      console.log('[trading] auto_trader_latest.md not found');
    }

    // Parse balance - prefer latest file, fallback to strategy
    let balance = parseBalanceFromStrategy(latestContent) || parseBalanceFromStrategy(strategyContent);
    
    // Target is always $500 for the Mac Mini mission
    const target = 500;
    
    // Calculate progress
    const progress = Math.min(Math.round((balance / target) * 100), 100);
    
    // Parse last action from latest file
    const lastAction = parseLastAction(latestContent);

    const status: TradingStatus = {
      balance,
      target,
      progress,
      lastAction,
      lastUpdate,
    };

    return c.json(status);
  } catch (error) {
    console.error('[trading] Error reading trading data:', error);
    return c.json({
      balance: 0,
      target: 500,
      progress: 0,
      lastAction: 'Error loading data',
      lastUpdate: new Date().toISOString(),
    }, 500);
  }
});

// GET /decisions - Trading decisions from auto_trader_runs.jsonl + market reports
app.get('/decisions', async (c) => {
  try {
    const workspaceDir = process.env.WORKSPACE_DIR || '/home/openclaw/.openclaw/workspace';
    const page = parseInt(c.req.query('page') || '1', 10);
    const limit = parseInt(c.req.query('limit') || '10', 10);

    // Read auto_trader_runs.jsonl
    const runsPath = join(workspaceDir, 'trading', 'auto_trader_runs.jsonl');
    let runs: any[] = [];
    try {
      const content = readFileSync(runsPath, 'utf-8');
      runs = content.trim().split('\n').filter(Boolean).map(line => {
        try { return JSON.parse(line); } catch { return null; }
      }).filter(Boolean);
    } catch {}

    // Read market-report.jsonl (last N entries)
    const reportsPath = join(workspaceDir, 'trading', 'market-report.jsonl');
    let reports: any[] = [];
    try {
      const content = readFileSync(reportsPath, 'utf-8');
      reports = content.trim().split('\n').filter(Boolean).map(line => {
        try { return JSON.parse(line); } catch { return null; }
      }).filter(Boolean);
    } catch {}

    // Read latest markdown decision
    const latestPath = join(workspaceDir, 'trading', 'auto_trader_latest.md');
    let latestMarkdown = '';
    try {
      latestMarkdown = readFileSync(latestPath, 'utf-8');
    } catch {}

    // Combine runs and recent reports into a unified timeline
    const decisions = runs.map(r => ({
      ts: r.ts,
      type: 'decision' as const,
      action: r.signal?.action || 'HOLD',
      note: r.signal?.note || '',
      accountValue: r.accountValue,
      positions: r.positions || [],
    }));

    // Add market snapshots (last 50 only, with equity changes)
    const snapshots = reports.slice(-50).reverse().map(r => ({
      ts: r.ts,
      type: 'snapshot' as const,
      action: 'MONITOR',
      note: `BTC $${r.btc?.toLocaleString() || '?'} · ETH $${r.eth?.toLocaleString() || '?'} · SOL $${r.sol || '?'}`,
      accountValue: r.equity || 0,
      positions: r.positions || [],
    }));

    // Merge and sort by time desc
    const all = [...decisions, ...snapshots].sort((a, b) => 
      new Date(b.ts).getTime() - new Date(a.ts).getTime()
    );

    const total = all.length;
    const offset = (page - 1) * limit;
    const paged = all.slice(offset, offset + limit);

    return c.json({
      decisions: paged,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
      latestMarkdown,
    });
  } catch (error) {
    console.error('[trading] Error reading decisions:', error);
    return c.json({ decisions: [], total: 0, page: 1, limit: 10, pages: 0, latestMarkdown: '' }, 500);
  }
});

export default app;
