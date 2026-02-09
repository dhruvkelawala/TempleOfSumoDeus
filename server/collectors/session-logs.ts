import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { sqlite } from '../db/index.js';

const SESSIONS_DIR = '/home/openclaw/.openclaw/agents/main/sessions';

// Track what we've already ingested
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS ingestion_state (
    file TEXT PRIMARY KEY,
    last_offset INTEGER NOT NULL DEFAULT 0
  )
`);

interface SessionMessage {
  type: string;
  id: string;
  timestamp: string;
  message?: {
    role: string;
    content: any;
  };
}

function extractDescription(msg: SessionMessage): string | null {
  if (!msg.message) return null;
  const { role, content } = msg.message;
  
  if (role === 'user') {
    // Extract user message text
    if (typeof content === 'string') return content.slice(0, 200);
    if (Array.isArray(content)) {
      const text = content.find((c: any) => c.type === 'text');
      if (text) return text.text?.slice(0, 200) || null;
    }
    return null;
  }
  
  if (role === 'assistant') {
    // Extract assistant response or tool calls
    if (Array.isArray(content)) {
      const toolCall = content.find((c: any) => c.type === 'tool_use');
      if (toolCall) return `Tool: ${toolCall.name}`;
      const text = content.find((c: any) => c.type === 'text');
      if (text) return text.text?.slice(0, 200) || null;
    }
    if (typeof content === 'string') return content.slice(0, 200);
    return null;
  }
  
  if (role === 'toolResult') {
    return `Tool result: ${msg.message.toolName || 'unknown'}`;
  }
  
  return null;
}

function getActivityType(msg: SessionMessage): string {
  if (!msg.message) return 'system';
  const { role, content } = msg.message;
  
  if (role === 'user') {
    const text = typeof content === 'string' ? content : 
      Array.isArray(content) ? content.find((c: any) => c.type === 'text')?.text || '' : '';
    if (text.includes('[cron:')) return 'cron';
    if (text.includes('[Telegram')) return 'message';
    return 'user';
  }
  if (role === 'assistant') {
    if (Array.isArray(content) && content.some((c: any) => c.type === 'tool_use')) return 'tool';
    return 'assistant';
  }
  if (role === 'toolResult') return 'tool_result';
  return 'system';
}

const insertStmt = sqlite.prepare(
  'INSERT OR IGNORE INTO activities (id, type, description, timestamp, metadata) VALUES (?, ?, ?, ?, ?)'
);

const getOffset = sqlite.prepare('SELECT last_offset FROM ingestion_state WHERE file = ?');
const setOffset = sqlite.prepare('INSERT OR REPLACE INTO ingestion_state (file, last_offset) VALUES (?, ?)');

// Add unique constraint on activities.id if not exists
try {
  sqlite.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_activities_ext_id ON activities(id)');
} catch {}

export function ingestSessionLogs() {
  let totalIngested = 0;
  
  try {
    const files = readdirSync(SESSIONS_DIR)
      .filter(f => f.endsWith('.jsonl'))
      .map(f => ({
        name: f,
        path: join(SESSIONS_DIR, f),
        mtime: statSync(join(SESSIONS_DIR, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtime - a.mtime)
      .slice(0, 10); // Only process 10 most recent sessions

    for (const file of files) {
      const content = readFileSync(file.path, 'utf-8');
      const lines = content.split('\n').filter(Boolean);
      
      const row = getOffset.get(file.name) as any;
      const startFrom = row?.last_offset || 0;
      
      let count = 0;
      for (let i = startFrom; i < lines.length; i++) {
        try {
          const msg: SessionMessage = JSON.parse(lines[i]);
          if (msg.type !== 'message') continue;
          
          const desc = extractDescription(msg);
          if (!desc) continue;
          
          const type = getActivityType(msg);
          const ts = new Date(msg.timestamp).getTime();
          
          // Skip tool results to reduce noise
          if (type === 'tool_result') continue;
          
          insertStmt.run(
            msg.id,
            type,
            desc,
            ts,
            JSON.stringify({ sessionFile: file.name, role: msg.message?.role })
          );
          count++;
        } catch {}
      }
      
      setOffset.run(file.name, lines.length);
      totalIngested += count;
    }
  } catch (err) {
    console.error('[collector] Error ingesting session logs:', err);
  }
  
  return totalIngested;
}
