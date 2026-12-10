export interface ActivityItem {
  id: string;
  kind: "client" | "project" | "task" | "deliverable" | "payment";
  title: string;
  description: string;
  timestamp: string;
  href?: string;
}
