import { prisma } from "./db";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

export async function checkLoginRate(identity: string): Promise<boolean> {
  const failures = await prisma.loginAttempt.count({
    where: {
      identity,
      succeeded: false,
      createdAt: { gte: new Date(Date.now() - WINDOW_MS) },
    },
  });
  return failures < MAX_FAILURES;
}

export async function recordLoginAttempt(
  identity: string,
  ip: string | null,
  succeeded: boolean,
): Promise<void> {
  await prisma.loginAttempt.create({
    data: { identity, ip, succeeded },
  });
}
