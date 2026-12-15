import { queryOne, queryRows } from "../../utils/database.js";
import type {
  CreateIssueInput,
  IssueAccess,
  IssueFilters,
  IssueListItem,
  IssueRecord,
  Reporter,
  UpdateIssueInput,
  UpdateIssueResult,
} from "./issues.types.js";

export async function listIssues(
  filters: IssueFilters,
): Promise<IssueListItem[]> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.type) {
    values.push(filters.type);
    conditions.push(`type = $${values.length}`);
  }

  if (filters.status) {
    values.push(filters.status);
    conditions.push(`status = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const direction = filters.sort === "newest" ? "DESC" : "ASC";
  const issues = await queryRows<IssueRecord>(
    `SELECT id, title, description, type, status, reporter_id,
            created_at, updated_at
     FROM issues
     ${whereClause}
     ORDER BY created_at ${direction}, id ${direction}`,
    values,
  );
  const reporterIds = issues.map((issue) => issue.reporter_id);
  const reportersById = await getReportersByIds(reporterIds);

  return issues.map((issue) => withReporter(issue, reportersById));
}

export async function getIssue(
  issueId: number,
): Promise<IssueListItem | undefined> {
  const issue = await queryOne<IssueRecord>(
    `SELECT id, title, description, type, status, reporter_id,
            created_at, updated_at
     FROM issues
     WHERE id = $1`,
    [issueId],
  );

  if (!issue) {
    return undefined;
  }

  const reporter = await queryOne<Reporter>(
    `SELECT id, name, role
     FROM users
     WHERE id = $1`,
    [issue.reporter_id],
  );

  if (!reporter) {
    throw new Error(`Reporter ${issue.reporter_id} was not found`);
  }

  return withReporter(issue, new Map([[reporter.id, reporter]]));
}

export async function createIssue(
  input: CreateIssueInput,
  reporterId: number,
): Promise<IssueRecord> {
  const issue = await queryOne<IssueRecord>(
    `INSERT INTO issues (title, description, type, reporter_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, title, description, type, status, reporter_id,
               created_at, updated_at`,
    [input.title, input.description, input.type, reporterId],
  );

  if (!issue) {
    throw new Error("Issue insert returned no row");
  }

  return issue;
}

export async function updateIssue(
  issueId: number,
  updates: UpdateIssueInput,
  access: IssueAccess,
): Promise<UpdateIssueResult> {
  const assignments: string[] = [];
  const values: unknown[] = [issueId];

  if (updates.title !== undefined) {
    values.push(updates.title);
    assignments.push(`title = $${values.length}`);
  }

  if (updates.description !== undefined) {
    values.push(updates.description);
    assignments.push(`description = $${values.length}`);
  }

  if (updates.type !== undefined) {
    values.push(updates.type);
    assignments.push(`type = $${values.length}`);
  }

  const maintainerParam = values.length + 1;
  const reporterParam = values.length + 2;
  values.push(access.role === "maintainer", access.userId);

  // Keep the contributor ownership and open-status check atomic with the update.
  const issue = await queryOne<IssueRecord>(
    `UPDATE issues
     SET ${assignments.join(", ")}, updated_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND ($${maintainerParam}::boolean OR
            (reporter_id = $${reporterParam} AND status = 'open'))
     RETURNING id, title, description, type, status, reporter_id,
               created_at, updated_at`,
    values,
  );

  if (issue) {
    return { kind: "updated", issue };
  }

  const existingIssue = await queryOne<{ id: number }>(
    "SELECT id FROM issues WHERE id = $1",
    [issueId],
  );
  return existingIssue ? { kind: "forbidden" } : { kind: "not_found" };
}

export async function deleteIssue(issueId: number): Promise<boolean> {
  const deleted = await queryOne<{ id: number }>(
    "DELETE FROM issues WHERE id = $1 RETURNING id",
    [issueId],
  );

  return deleted !== undefined;
}

async function getReportersByIds(
  reporterIds: number[],
): Promise<Map<number, Reporter>> {
  if (reporterIds.length === 0) {
    return new Map();
  }

  const reporters = await queryRows<Reporter>(
    `SELECT id, name, role
     FROM users
     WHERE id = ANY($1::int[])`,
    [reporterIds],
  );

  return new Map(reporters.map((reporter) => [reporter.id, reporter]));
}

function withReporter(
  issue: IssueRecord,
  reportersById: Map<number, Reporter>,
): IssueListItem {
  const reporter = reportersById.get(issue.reporter_id);
  if (!reporter) {
    throw new Error(`Reporter ${issue.reporter_id} was not found`);
  }

  const { reporter_id: _reporterId, ...issueDetails } = issue;
  return { ...issueDetails, reporter };
}
