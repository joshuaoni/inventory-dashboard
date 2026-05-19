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
  | "In Progress"
  | "Rejected"
  | "Closed"
  | "Under Review"
  | "Approved"
  | "Implemented"
  | "Planned"
  | "Pending Closure";

export interface IssueRecordAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
}

export interface IssueRecord {
  id: string;
  title: string;
  description?: string;
  type?: string;
  category?: string;
  useCaseImpact?: string;
  raisedBy: string;
  adminName?: string;
  resolverName?: string;
  assignedByName?: string;
  status: IssueStatus;
  priority: IssuePriority;
  workstations?: string;
  attachments?: IssueRecordAttachment[];
  createdAt?: string;
}
