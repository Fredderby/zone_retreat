import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { logAudit } from "./audit";
import { prisma } from "./db";
import { getEnv } from "./env";
import { checkLoginRate, recordLoginAttempt } from "./rate-limit";
import type { SessionUser } from "./rbac";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
  rememberMe: z.union([z.boolean(), z.string()]).optional(),
});

function identityFromHeaders(ip: string | null, email: string): string {
  return `${email}:${ip ?? "unknown"}`;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: getEnv().nextAuthSecret || undefined,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        rememberMe: { label: "Remember me", type: "checkbox" },
      },
      authorize: async (credentials) => {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const h = await headers().catch(() => null);
        const ip = h?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
        const identity = identityFromHeaders(ip, email);

        const [allowed, user] = await Promise.all([
          checkLoginRate(identity),
          prisma.user.findUnique({ where: { email } }),
        ]);
        if (!allowed) return null;

        const valid = Boolean(user?.active) && (await bcrypt.compare(password, user?.passwordHash ?? ""));

        await Promise.all([
          recordLoginAttempt(identity, ip, valid),
          logAudit({
            userId: user?.id,
            action: valid ? "LOGIN_SUCCESS" : "LOGIN_FAILED",
            entityType: "User",
            entityId: user?.id ?? null,
            details: { email, ip },
            ip,
          }),
          valid && user
            ? prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
            : Promise.resolve(),
        ]);

        if (!valid || !user) return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user?.id) token.id = user.id;
      return token;
    },
    session: ({ session, token }) => {
      if (session.user && token.id) session.user.id = String(token.id);
      return session;
    },
  },
});

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, role: true, active: true },
  });
  if (!user?.active) return null;
  return user;
}
