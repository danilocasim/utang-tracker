/**
 * Generates a 6-character alphanumeric invite code.
 *
 * Why: Invite codes are how family members join a household.
 * They need to be short enough to share verbally or via text,
 * and uppercase-only to avoid confusion (no l/1/I ambiguity).
 */
export const generateInviteCode = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * chars.length);
    code += chars[idx];
  }
  return code;
};
