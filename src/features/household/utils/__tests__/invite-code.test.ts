import { generateInviteCode } from "../invite-code";

/**
 * Tests for invite code generation.
 *
 * Why: Invite codes are how family members join a household.
 * They must be short, readable, and unique enough to avoid collisions.
 */
describe("generateInviteCode", () => {
  it("should return a 6-character string", () => {
    const code = generateInviteCode();
    expect(code).toHaveLength(6);
  });

  it("should contain only uppercase alphanumeric characters", () => {
    const code = generateInviteCode();
    expect(code).toMatch(/^[A-Z0-9]{6}$/);
  });

  it("should generate unique codes on consecutive calls", () => {
    const codes = new Set(
      Array.from({ length: 100 }, () => generateInviteCode())
    );
    // With 36^6 possible codes, 100 calls should never collide
    expect(codes.size).toBe(100);
  });
});
