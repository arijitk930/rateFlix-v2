import createError from "http-errors";
import { prisma } from "../../lib/prisma";

/** Resolve a public username to the internal user id, or 404. */
export async function findUserIdOrThrow(username: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (!user) throw createError(404, "User not found");
  return user.id;
}
