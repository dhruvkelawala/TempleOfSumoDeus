import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { cors } from 'hono/cors';
import { EventEmitter } from 'node:events';

// Import route handlers
import activityRouter from './routes/activity.js';
import calendarRouter from './routes/calendar.js';
import searchRouter from './routes/search.js';
import tradingRouter from './routes/trading.js';
import skillsRouter from './routes/skills.js';
import usageRouter from './routes/usage.js';
import { ingestSessionLogs } from './collectors/session-logs.js';

// Set environment variables
process.env.OPENCLAW_CONFIG = '/home/openclaw/.openclaw/openclaw.json';
process.env.WORKSPACE_DIR = '/home/openclaw/.openclaw/workspace';
process.env.GATEWAY_URL = process.env.GATEWAY_URL || 'http://100.99.101.90:18789';
process.env.GATEWAY_TOKEN = process.env.GATEWAY_TOKEN || 'c22c9a126cd3fa42455962832c72e07f557660bb0c23e699';

const app = new Hono();

app.use(cors());

// SSE event emitter for broadcasting to all connected clients
export const sseEmitter = new EventEmitter();
sseEmitter.setMaxListeners(100);

// Mount API routes first
app.route('/api/activity', activityRouter);
app.route('/api/calendar', calendarRouter);
app.route('/api/search', searchRouter);
app.route('/api/trading', tradingRouter);
app.route('/api/skills', skillsRouter);
app.route('/api/usage', usageRouter);

// SSE endpoint for real-time updates
app.get('/api/events', async (c) => {
  const encoder = new TextEncoder();
  
  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection message
      controller.enqueue(encoder.encode('event: connected\ndata: {"message": "SSE connected"}\n\n'));
      
      // Handler for new activities
      const onNewActivities = (data: { count: number }) => {
        controller.enqueue(
          encoder.encode(`event: new-activities\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };
      
      // Subscribe to events
      sseEmitter.on('new-activities', onNewActivities);
      
      // Set up heartbeat every 10s
      const heartbeatInterval = setInterval(() => {
        controller.enqueue(encoder.encode('event: heartbeat\ndata: {"ts": ' + Date.now() + '}\n\n'));
      }, 10_000);
      
      // Clean up on close
      c.req.raw.signal.addEventListener('abort', () => {
        clearInterval(heartbeatInterval);
        sseEmitter.off('new-activities', onNewActivities);
        controller.close();
      });
    },
  });
  
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
});

// Serve static SPA files
app.use('/*', serveStatic({ root: './dist' }));

// SPA fallback — serve index.html for non-API routes
app.get('*', async (c) => {
  const { readFileSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const html = readFileSync(resolve(process.cwd(), 'dist', 'index.html'), 'utf-8');
  return c.html(html);
});

const port = 3001;
console.log(`Server running on port ${port}`);

serve({
  fetch: app.fetch,
  port
});

// Ingest session logs on startup and every 60s
const count = ingestSessionLogs();
console.log(`[collector] Ingested ${count} activities on startup`);
setInterval(() => {
  const n = ingestSessionLogs();
  if (n > 0) {
    console.log(`[collector] Ingested ${n} new activities`);
    // Broadcast to all connected SSE clients
    sseEmitter.emit('new-activities', { count: n });
  }
}, 60_000);
