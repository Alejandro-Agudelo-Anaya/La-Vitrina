import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { getAdminDatabase } from "@/infrastructure/database/client";
import { addresses, profiles } from "@/infrastructure/database/schema";

export async function getCurrentMember() {
  const baseUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!baseUrl || !publishableKey) return null;

  const auth = createServerAuth({
    baseUrl: `${baseUrl}/auth`,
    publishableKey,
    cookies: await cookies(),
  });
  const { data } = await auth.getSession();
  if (!data?.session?.user?.id) return null;

  const { database } = await getAdminDatabase();
  const [member] = await database
    .select()
    .from(profiles)
    .where(eq(profiles.ownerId, data.session.user.id))
    .limit(1);
  if (!member) return null;
  const memberAddresses = await database
    .select()
    .from(addresses)
    .where(eq(addresses.ownerId, data.session.user.id));

  return { user: data.session.user, profile: member, addresses: memberAddresses };
}
