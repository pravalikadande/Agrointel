import { describe, expect, it } from "vitest";
import { assessmentDisclosure, canReviewClaims, isFarmerRole, validateCompensationInputs } from "../shared/agrointelPolicy";

describe("AgroIntel claim policy", () => {
  it("keeps role boundaries clear", () => {
    expect(isFarmerRole("user")).toBe(true);
    expect(isFarmerRole("farmer")).toBe(true);
    expect(isFarmerRole("officer")).toBe(false);
    expect(canReviewClaims("officer")).toBe(true);
    expect(canReviewClaims("admin")).toBe(true);
    expect(canReviewClaims("farmer")).toBe(false);
  });

  it("requires complete compensation inputs whenever a decision includes a calculation", () => {
    expect(validateCompensationInputs({})).toEqual({ valid: true });
    expect(validateCompensationInputs({ approvedAreaHectares: 1.8 })).toMatchObject({ valid: false });
    expect(validateCompensationInputs({ approvedAreaHectares: 1.8, policyRatePerHectare: 25000, recommendedCompensation: 45000 })).toEqual({ valid: true });
  });

  it("retains a clear AI-assessment limitation", () => {
    expect(assessmentDisclosure).toContain("does not replace government verification");
  });
});
