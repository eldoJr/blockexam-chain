import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;
type Param = null | number | bigint | string | NodeJS.ArrayBufferView;

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
  db.exec(schema);
  return db;
}

/** Run `fn` in a transaction. Nested calls reuse the outer transaction. */
export function tx<T>(db: Db, fn: () => T): T {
  if (db.isTransaction) return fn();
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export const one = <T>(db: Db, sql: string, ...params: Param[]) => db.prepare(sql).get(...params) as T | undefined;
export const all = <T>(db: Db, sql: string, ...params: Param[]) => db.prepare(sql).all(...params) as T[];
export const run = (db: Db, sql: string, ...params: Param[]) => db.prepare(sql).run(...params);
