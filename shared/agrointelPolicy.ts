export type CompensationInputs = {
  approvedAreaHectares?: number;
  policyRatePerHectare?: number;
  recommendedCompensation?: number;
};

export const assessmentDisclosure = "AI-assisted assessment is supporting evidence only and does not replace government verification or compensation approval.";

export function isFarmerRole(role: string) {
  return role === "user" || role === "farmer";
}

export function canReviewClaims(role: string) {
  return role === "officer" || role === "admin";
}

export function validateCompensationInputs(inputs: CompensationInputs) {
  const values = [inputs.approvedAreaHectares, inputs.policyRatePerHectare, inputs.recommendedCompensation];
  const supplied = values.filter((value) => value !== undefined).length;
  if (supplied === 0) return { valid: true } as const;
  if (supplied !== 3) return { valid: false, message: "Record approved area, policy rate, and recommended compensation together to keep the calculation transparent." } as const;
  if (inputs.approvedAreaHectares! <= 0 || inputs.policyRatePerHectare! < 0 || inputs.recommendedCompensation! < 0) return { valid: false, message: "Compensation inputs must use valid non-negative values and a positive approved area." } as const;
  return { valid: true } as const;
}
