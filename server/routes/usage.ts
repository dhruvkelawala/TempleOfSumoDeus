import { Hono } from 'hono';
import { loadConfig } from '/home/openclaw/openclaw-git/src/config/config.js';
import { loadCostUsageSummary, loadSessionCostSummary } from '/home/openclaw/openclaw-git/src/infra/session-cost-usage.js';

const app = new Hono();

// Types matching the gateway response
export interface TokenUsage {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  totalTokens: number;
  totalCost: number;
  inputCost: number;
  outputCost: number;
  cacheReadCost: number;
  cacheWriteCost: number;
  missingCostEntries: number;
  messageCounts?: {
    total: number;
    user: number;
    assistant: number;
    toolCalls: number;
    toolResults: number;
    errors: number;
  };
  modelUsage?: Array<{
    provider?: string;
    model?: string;
    count: number;
    totals: {
      input: number;
      output: number;
      totalTokens: number;
      totalCost: number;
    };
  }>;
}

export interface SessionUsage {
  key: string;
  label?: string;
  sessionId?: string;
  updatedAt?: number;
  agentId?: string;
  channel?: string;
  model?: string;
  usage: TokenUsage | null;
}

export interface UsageResponse {
  updatedAt: number;
  startDate: string;
  endDate: string;
  sessions: SessionUsage[];
  totals: Omit<TokenUsage, 'messageCounts' | 'modelUsage'>;
  aggregates: {
    messages: {
      total: number;
      user: number;
      assistant: number;
      toolCalls: number;
      toolResults: number;
      errors: number;
    };
    tools: {
      totalCalls: number;
      uniqueTools: number;
      tools: Array<{ name: string; count: number }>;
    };
    byModel: Array<{
      provider?: string;
      model?: string;
      count: number;
      totals: {
        input: number;
        output: number;
        totalTokens: number;
        totalCost: number;
      };
    }>;
    byProvider: Array<{
      provider?: string;
      count: number;
      totals: {
        totalTokens: number;
        totalCost: number;
      };
    }>;
    daily: Array<{
      date: string;
      tokens: number;
      cost: number;
      messages: number;
      toolCalls: number;
      errors: number;
    }>;
  };
}

// GET / - Get usage data for all sessions
app.get('/', async (c) => {
  try {
    const days = parseInt(c.req.query('days') || '30', 10);
    
    const config = loadConfig();
    const now = Date.now();
    const startMs = now - days * 24 * 60 * 60 * 1000;
    const endMs = now;

    const summary = await loadCostUsageSummary({ startMs, endMs, config });

    // Transform to match expected response format
    const response: UsageResponse = {
      updatedAt: now,
      startDate: new Date(startMs).toISOString().split('T')[0],
      endDate: new Date(endMs).toISOString().split('T')[0],
      sessions: [], // Sessions list not available from this function
      totals: summary.totals,
      aggregates: {
        messages: summary.messages || { total: 0, user: 0, assistant: 0, toolCalls: 0, toolResults: 0, errors: 0 },
        tools: summary.tools || { totalCalls: 0, uniqueTools: 0, tools: [] },
        byModel: summary.modelUsage || [],
        byProvider: [], // Not directly available
        daily: summary.dailyBreakdown?.map((d: any) => ({
          date: d.date,
          tokens: d.tokens,
          cost: d.cost,
          messages: 0,
          toolCalls: 0,
          errors: 0,
        })) || [],
      },
    };

    return c.json(response);
  } catch (error) {
    console.error('Failed to fetch usage data:', error);
    return c.json({ 
      error: `Failed to fetch usage data: ${(error as Error).message}` 
    }, 500);
  }
});

// GET /:sessionKey - Get usage data for a specific session
app.get('/:sessionKey', async (c) => {
  try {
    const sessionKey = c.req.param('sessionKey');
    const days = parseInt(c.req.query('days') || '30', 10);
    
    const config = loadConfig();
    const now = Date.now();
    const startMs = now - days * 24 * 60 * 60 * 1000;
    const endMs = now;

    // This would need session file resolution - simplified for now
    const summary = await loadCostUsageSummary({ startMs, endMs, config });

    return c.json({
      updatedAt: now,
      startDate: new Date(startMs).toISOString().split('T')[0],
      endDate: new Date(endMs).toISOString().split('T')[0],
      session: {
        key: sessionKey,
        usage: summary.totals,
      },
      totals: summary.totals,
      aggregates: {
        messages: summary.messages,
        tools: summary.tools,
        byModel: summary.modelUsage,
        byProvider: [],
        daily: summary.dailyBreakdown || [],
      },
    });
  } catch (error) {
    console.error('Failed to fetch session usage data:', error);
    return c.json({ 
      error: `Failed to fetch session usage data: ${(error as Error).message}` 
    }, 500);
  }
});

export default app;
