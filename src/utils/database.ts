import type { QueryResultRow } from "pg";
import { pool } from "../db/index.js";

export async function queryRows<Row extends QueryResultRow>(
  sql: string,
  values: unknown[] = [],
): Promise<Row[]> {
  const result = await pool.query<Row, unknown[]>(sql, values);
  return result.rows;
}

export async function queryOne<Row extends QueryResultRow>(
  sql: string,
  values: unknown[] = [],
): Promise<Row | undefined> {
  const rows = await queryRows<Row>(sql, values);
  return rows[0];
}
