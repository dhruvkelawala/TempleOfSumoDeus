import { Hono } from 'hono';
import { readFileSync } from 'node:fs';

const app = new Hono();

const CRON_JOBS_PATH = '/home/openclaw/.openclaw/cron/jobs.json';

app.get('/', async (c) => {
  try {
    const data = JSON.parse(readFileSync(CRON_JOBS_PATH, 'utf-8'));
    const cronJobs = (data.jobs || []).map((job: any) => ({
      id: job.id,
      name: job.name || job.id,
      schedule: formatSchedule(job.schedule),
      enabled: job.enabled !== false,
      lastRun: job.state?.lastRunAtMs ? new Date(job.state.lastRunAtMs).toISOString() : null,
      nextRun: job.state?.nextRunAtMs ? new Date(job.state.nextRunAtMs).toISOString() : null,
      lastStatus: job.state?.lastStatus || null,
      description: job.payload?.text || job.payload?.message || '',
      sessionTarget: job.sessionTarget,
    }));

    return c.json({ cronJobs });
  } catch (error) {
    return c.json({ error: `Failed to read cron jobs: ${(error as Error).message}`, cronJobs: [] }, 500);
  }
});

function formatSchedule(schedule: any): string {
  if (!schedule) return 'unknown';
  if (schedule.kind === 'cron') return `${schedule.expr}${schedule.tz ? ` (${schedule.tz})` : ''}`;
  if (schedule.kind === 'every') return `every ${Math.round((schedule.everyMs || 0) / 60000)}m`;
  if (schedule.kind === 'at') return `at ${schedule.at}`;
  return JSON.stringify(schedule);
}

export default app;
