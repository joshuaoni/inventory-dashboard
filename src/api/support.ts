import type { IssueRecord } from "../components/SupportLog/types";

export const SUPPORT_MOCK_DATA: IssueRecord[] = [
  { id: "1", title: "Electrical", category: "Electrical", type: "Operational", useCaseImpact: "Electrical", raisedBy: "Dunamis Ike", adminName: "Dunamis Ike", status: "Submitted", priority: "Critical", workstations: "Printing (125)" },
  { id: "2", title: "Environmental", category: "Environmental", type: "ERP Related", useCaseImpact: "Environmental", raisedBy: "Jameson Quadri", adminName: "Jameson Quadri", status: "Assigned", priority: "High", workstations: "Printing (125)" },
  { id: "3", title: "Aerospace", category: "Aerospace", type: "Operational", useCaseImpact: "Aerospace", raisedBy: "Chiamaka", adminName: "Chiamaka", status: "Rejected", priority: "Medium", workstations: "Sanding (43)" },
  { id: "4", title: "Resin", category: "Resin", type: "Operational", useCaseImpact: "Resin", raisedBy: "Ifeanyi", adminName: "Ifeanyi", status: "Closed", priority: "Low", workstations: "Sanding (43)" },
  { id: "5", title: "Industrial", category: "Industrial", type: "Operational", useCaseImpact: "Industrial", raisedBy: "Temidayo", adminName: "Temidayo", status: "Submitted", priority: "Medium", workstations: "Sanding (43)" },
  { id: "6", title: "Chemical", category: "Chemical", type: "ERP Related", useCaseImpact: "Chemical", raisedBy: "Ngozi", adminName: "Ngozi", status: "Rejected", priority: "Medium", workstations: "Sanding (43)" },
  { id: "7", title: "Software", category: "Software", type: "Closed", useCaseImpact: "Software", raisedBy: "Olamide", adminName: "Olamide", status: "Closed", priority: "High", workstations: "Coating (75)" },
  { id: "8", title: "Biomedical", category: "Biomedical", type: "ERP Related", useCaseImpact: "Biomedical", raisedBy: "Samuel James", adminName: "Samuel James", status: "Assigned", priority: "Medium", workstations: "Sanding (43)" },
  { id: "9", title: "Civil", category: "Civil", type: "ERP Related", useCaseImpact: "Civil", raisedBy: "Toluwa", adminName: "Toluwa", status: "Rejected", priority: "High", workstations: "Sanding (43)" },
  { id: "10", title: "Electrical", category: "Electrical", type: "Operational", useCaseImpact: "Electrical", raisedBy: "Efe", adminName: "Efe", status: "Closed", priority: "Critical", workstations: "Sanding (43)" },
  { id: "11", title: "Mechanical", category: "Mechanical", type: "ERP Related", useCaseImpact: "Mechanical", raisedBy: "Yetunde", adminName: "Yetunde", status: "Assigned", priority: "High", workstations: "Sanding (43)" },
];

export async function fetchSupportIssues(): Promise<IssueRecord[]> {
  return Promise.resolve(SUPPORT_MOCK_DATA);
}

export async function fetchSupportFeatureRequests(): Promise<IssueRecord[]> {
  return Promise.resolve(SUPPORT_MOCK_DATA);
}
