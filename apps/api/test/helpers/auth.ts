import type { Response } from "supertest";
import type { Test } from "supertest";
import type TestAgent from "supertest/lib/agent";

export const PASSWORD = "correct horse battery";

let counter = 0;
export function newUser(overrides: Partial<Record<string, string>> = {}) {
  counter += 1;
  return {
    email: `user${counter}-${Date.now()}@example.test`,
    username: `user_${counter}_${Date.now() % 100_000}`,
    displayName: `User ${counter}`,
    password: PASSWORD,
    ...overrides,
  };
}

/** Parse Set-Cookie headers into { name: { value, attributes } }. */
export function cookiesOf(res: Response) {
  const raw = res.headers["set-cookie"] as unknown as string[] | undefined;
  const out: Record<string, { value: string; attrs: string }> = {};
  for (const line of raw ?? []) {
    const [pair, ...attrs] = line.split(";");
    const [name, ...value] = pair!.split("=");
    out[name!.trim()] = { value: value.join("="), attrs: attrs.join(";").toLowerCase() };
  }
  return out;
}

export async function registerAgent(agent: TestAgent<Test>, overrides = {}) {
  const user = newUser(overrides);
  const res = await agent.post("/api/auth/register").send(user);
  if (res.status !== 201)
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { user, res };
}
