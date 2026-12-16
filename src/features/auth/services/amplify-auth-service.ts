import { eq } from "drizzle-orm";

import type {
  LoginInput,
  RegistrationInput,
} from "@/features/auth/domain/registration";
import { getInternalEmail } from "@/features/auth/services/internal-identity";
import { getAdminDatabase } from "@/infrastructure/database/client";
import { addresses, profiles } from "@/infrastructure/database/schema";

export class InvalidCredentials extends Error {}
export class UsernameTaken extends Error {}

interface AuthUser {
  id: string;
  name?: string | null;
}

interface AuthAnswer {
  user?: AuthUser | null;
  data?: {
    user?: AuthUser | null;
    session?: unknown;
  } | null;
  code?: string;
  message?: string;
}

function getBackendConfig() {
  const baseUrl = process.env.AMPLIFY_BACKEND_URL;
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!baseUrl || !publishableKey) {
    throw new Error("Amplify backend configuration is unavailable");
  }
  return { baseUrl, publishableKey };
}

async function authRequest(
  path: string,
  body: Record<string, unknown>,
  origin: string,
) {
  const { baseUrl, publishableKey } = getBackendConfig();
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      apikey: publishableKey,
      "content-type": "application/json",
      origin,
      "x-amplifygen3-locale": "es",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => ({}))) as AuthAnswer;
  if (!response.ok) {
    if (
      path === "/auth/sign-up/email" &&
      payload.code?.startsWith("USER_ALREADY_EXISTS")
    )
      throw new UsernameTaken();
    if (
      path === "/auth/sign-in/email" &&
      [400, 401, 403].includes(response.status)
    )
      throw new InvalidCredentials();
    throw new Error("Authentication failed");
  }
  return { payload, response };
}

export async function registerMember(input: RegistrationInput, origin: string) {
  const email = getInternalEmail(input.username);
  const { database } = await getAdminDatabase();
  const [existing] = await database
    .select({ username: profiles.username })
    .from(profiles)
    .where(eq(profiles.username, input.username))
    .limit(1);
  if (existing) throw new UsernameTaken();
  const { payload, response } = await authRequest(
    "/auth/sign-up/email",
    {
      email,
      password: input.password,
      name: `${input.firstName} ${input.lastName}`,
    },
    origin,
  );
  const user = payload.data?.user ?? payload.user;
  if (!user?.id) throw new Error("Auth provider did not return a user");

  await database.transaction(async (transaction) => {
    await transaction.insert(profiles).values({
      ownerId: user.id,
      username: input.username,
      firstName: input.firstName,
      lastName: input.lastName,
      documentId: input.documentId,
      phone: input.phone,
      locale: "es",
    });
    await transaction.insert(addresses).values({
      ownerId: user.id,
      label: "Home",
      lineOne: input.address.lineOne,
      city: input.address.city,
      stateRegion: input.address.stateRegion,
      postalCode: input.address.postalCode,
      country: input.address.country,
      deliveryNotes: input.address.deliveryNotes,
      isDefault: true,
    });
  });

  return { user, setCookieHeaders: response.headers.getSetCookie() };
}

export async function signInMember(input: LoginInput, origin: string) {
  const email = getInternalEmail(input.username);
  const { database } = await getAdminDatabase();
  const [profile] = await database
    .select({ ownerId: profiles.ownerId })
    .from(profiles)
    .where(eq(profiles.username, input.username))
    .limit(1);
  if (!profile) throw new InvalidCredentials();

  const { payload, response } = await authRequest(
    "/auth/sign-in/email",
    {
      email,
      password: input.password,
    },
    origin,
  );
  const user = payload.data?.user ?? payload.user;
  if (!user?.id) throw new Error("Invalid username or password");
  return { user, setCookieHeaders: response.headers.getSetCookie() };
}
