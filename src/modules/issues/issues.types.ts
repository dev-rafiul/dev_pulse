export const ISSUE_TYPES = ["bug", "feature_request"] as const;
export const ISSUE_STATUSES = ["open", "in_progress", "resolved"] as const;
export const ISSUE_SORTS = ["newest", "oldest"] as const;

export type IssueType = (typeof ISSUE_TYPES)[number];
export type IssueStatus = (typeof ISSUE_STATUSES)[number];
export type IssueSort = (typeof ISSUE_SORTS)[number];

export interface IssueRecord {
  id: number;
  title: string;
  description: string;
  type: IssueType;
  status: IssueStatus;
  reporter_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface Reporter {
  id: number;
  name: string;
  role: "contributor" | "maintainer";
}

export interface IssueListItem extends Omit<IssueRecord, "reporter_id"> {
  reporter: Reporter;
}

export interface IssueFilters {
  sort: IssueSort;
  type?: IssueType;
  status?: IssueStatus;
}

export interface CreateIssueInput {
  title: string;
  description: string;
  type: IssueType;
}

export interface UpdateIssueInput {
  title?: string;
  description?: string;
  type?: IssueType;
}

export interface IssueAccess {
  userId: number;
  role: Reporter["role"];
}

export type UpdateIssueResult =
  | { kind: "updated"; issue: IssueRecord }
  | { kind: "forbidden" }
  | { kind: "not_found" };
