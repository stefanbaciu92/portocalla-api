import { query } from '../db.js';
import { notFound } from '../lib/errors.js';

// The writes that work the same for every table. Table names come only from the
// models in this folder, never from a request.
export function baseModel(table, label) {
  return {
    async insert(columns) {
      const { insertId } = await query('INSERT INTO ?? SET ?', [table, columns]);
      return insertId;
    },

    async update(id, columns) {
      const { affectedRows } = await query('UPDATE ?? SET ? WHERE `id` = ?', [table, columns, id]);
      if (!affectedRows) throw notFound(label);
    },

    // Rows are never removed. "Deleting" hides them by setting is_Active to 0,
    // and an update that sets it back to 1 restores them.
    async deactivate(id) {
      await this.update(id, { is_Active: 0 });
    },
  };
}

// Builds "a AND b" from [sql, ...params] pairs, skipping empty ones
export function where(...conditions) {
  const used = conditions.filter(Boolean);
  return {
    sql: used.length ? `WHERE ${used.map(([sql]) => `(${sql})`).join(' AND ')}` : '',
    params: used.flatMap(([, ...params]) => params),
  };
}
