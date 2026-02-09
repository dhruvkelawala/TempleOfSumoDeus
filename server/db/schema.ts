import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const activities = sqliteTable('activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type').notNull(),
  description: text('description').notNull(),
  timestamp: integer('timestamp').notNull(),
  metadata: text('metadata'),
});

export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;
