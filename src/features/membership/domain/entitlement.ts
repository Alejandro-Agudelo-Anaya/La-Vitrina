export interface MembershipEntitlement {
  status: string;
  renewsAt: Date | null;
}

export function hasMembershipAccess(
  membership: MembershipEntitlement | null,
  now = new Date(),
): boolean {
  return Boolean(
    membership &&
      membership.status === "active" &&
      membership.renewsAt &&
      membership.renewsAt.getTime() > now.getTime(),
  );
}
