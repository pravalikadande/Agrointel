export type ClaimStatus = "Under review" | "Clarification needed" | "Approved for inspection" | "Draft";

export const previewClaims = [
  {
    id: "AG-2026-10482",
    crop: "Paddy",
    farm: "Survey 14/2B · East plot",
    incident: "Heavy rain",
    incidentDate: "18 Aug 2026",
    status: "Under review" as ClaimStatus,
    severity: "Moderate",
    updated: "Today, 10:32",
  },
  {
    id: "AG-2026-10231",
    crop: "Chilli",
    farm: "Survey 14/2B · North plot",
    incident: "Storm",
    incidentDate: "03 Aug 2026",
    status: "Clarification needed" as ClaimStatus,
    severity: "Mild",
    updated: "Yesterday",
  },
  {
    id: "AG-2026-09914",
    crop: "Paddy",
    farm: "Survey 14/2B · East plot",
    incident: "Flooding",
    incidentDate: "13 Jul 2026",
    status: "Approved for inspection" as ClaimStatus,
    severity: "Severe",
    updated: "12 Aug 2026",
  },
];

export const activity = [
  { title: "Evidence received", detail: "Four field photographs were attached to AG-2026-10482.", time: "10:32" },
  { title: "Officer assigned", detail: "M. Reddy is reviewing the submitted information.", time: "Yesterday" },
  { title: "Weather context added", detail: "Rainfall conditions were recorded as supporting evidence.", time: "18 Aug" },
];
