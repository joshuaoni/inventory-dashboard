export type IssueType =
  | "Operational Issue"
  | "ERP Related"
  | "Operational issues"
  | "Closed"
  | "Operational";

export type IssuePriority = "Critical" | "High" | "Medium" | "Low";

export type IssueStatus =
  | "Submitted"
  | "Assigned"
  | "Rejected"
  | "Closed"
  | "Under Review"
  | "Approved"
  | "Implemented"
  | "Planned";

export interface IssueRecord {
  id: string;
  title: string;
  type?: string;
  category?: string;
  useCaseImpact?: string;
  raisedBy: string;
  adminName?: string;
  status: IssueStatus;
  priority: IssuePriority;
  workstations?: string;
}
