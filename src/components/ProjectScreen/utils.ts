import type { Project } from "../../store/projectStore";

export function isFulfillmentStation(ws: { name?: string }): boolean {
  return ws.name?.trim().toLowerCase() === "fulfillment";
}

export function searchProjects(
  projects: Project[],
  normalizedSearch: string,
): Project[] {
  if (normalizedSearch.length === 0) return projects;
  return projects.filter((p) => {
    const name = p.name?.toLowerCase() ?? "";
    const idTag = p.idTag?.toLowerCase() ?? "";
    const status = p.status?.toLowerCase() ?? "";
    const workstationNames = p.workstations
      .map((ws) => ws.name.toLowerCase())
      .join(" ");
    return (
      name.includes(normalizedSearch) ||
      idTag.includes(normalizedSearch) ||
      status.includes(normalizedSearch) ||
      workstationNames.includes(normalizedSearch)
    );
  });
}
