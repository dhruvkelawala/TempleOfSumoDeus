import { Hono } from 'hono';
import { db } from '../db/index.js';
import { activities } from '../db/schema.js';
import { desc } from 'drizzle-orm';

const app = new Hono();

app.get('/', async (c) => {
  const limit = Number(c.req.query('limit')) || 20;
  const offset = Number(c.req.query('offset')) || 0;

  const results = await db
    .select()
    .from(activities)
    .orderBy(desc(activities.timestamp))
    .limit(limit)
    .offset(offset);

  return c.json({ activities: results, limit, offset });
});

export default app;
