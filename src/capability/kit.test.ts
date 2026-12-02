import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createHealthRoute, createMcpRoute, isTrustedVercelCaller } from "./kit";
import { capability } from "./server";

const TEAM = "team_abc123";
const ISSUER = "https://oidc.vercel.com/acme";
let privateKey: CryptoKey;
let jwk: Record<string, unknown>;

beforeAll(async () => {
  const pair = await generateKeyPair("RS256", { extractable: true });
  privateKey = pair.privateKey;
  jwk = { ...(await exportJWK(pair.publicKey)), kid: "k1", alg: "RS256", use: "sig" };
});

function stubVercelKeys() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url === `${ISSUER}/.well-known/openid-configuration`) return Response.json({ jwks_uri: `${ISSUER}/.well-known/jwks` });
      if (url === `${ISSUER}/.well-known/jwks`) return Response.json({ keys: [jwk] });
      return new Response("not found", { status: 404 });
    }),
  );
}

function token(claims: Record<string, unknown> = {}, expiresIn = "1h") {
  return new SignJWT({
    owner: "acme",
    owner_id: TEAM,
    project: "agent-hub",
    project_id: "prj_1",
    environment: "production",
    ...claims,
  })
    .setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setIssuer(String(claims.iss ?? ISSUER))
    .setAudience(String(claims.aud ?? "https://vercel.com/acme"))
    .setSubject("owner:acme:project:agent-hub:environment:production")
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(privateKey);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Vercel OIDC callers", () => {
  const callers = [{ teamId: TEAM, project: "agent-hub" }];

  it("accepts a production token from a trusted project", async () => {
    stubVercelKeys();
    expect(await isTrustedVercelCaller(await token(), callers)).toBe(true);
  });

  it("rejects other projects, teams, environments, audiences, issuers and expired tokens", async () => {
    stubVercelKeys();
    expect(await isTrustedVercelCaller(await token({ project: "other" }), callers)).toBe(false);
    expect(await isTrustedVercelCaller(await token({ owner_id: "team_other" }), callers)).toBe(false);
    expect(await isTrustedVercelCaller(await token({ environment: "preview" }), callers)).toBe(false);
    expect(await isTrustedVercelCaller(await token({ aud: "https://vercel.com/someone-else" }), callers)).toBe(false);
    expect(await isTrustedVercelCaller(await token({ iss: "https://evil.example.com" }), callers)).toBe(false);
    expect(await isTrustedVercelCaller(await token({}, "-1m"), callers)).toBe(false);
    expect(await isTrustedVercelCaller("not-a-jwt", callers)).toBe(false);
    expect(await isTrustedVercelCaller(await token(), [])).toBe(false);
  });

  it("lets a trusted project call /api/mcp without a shared token", async () => {
    stubVercelKeys();
    vi.stubEnv("CAPABILITY_TOKENS", "");
    vi.stubEnv("CAPABILITY_TRUSTED_CALLERS", `${TEAM}/agent-hub`);
    const request = async (bearer: string) =>
      createMcpRoute(capability).POST(
        new Request("https://capability.example.com/api/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
            authorization: `Bearer ${bearer}`,
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
        }),
      );
    expect((await request(await token())).status).toBe(200);
    expect((await request(await token({ project: "intruder" }))).status).toBe(401);
  });

  it("reports caller auth in health without values", async () => {
    vi.stubEnv("CAPABILITY_TOKENS", "");
    vi.stubEnv("CAPABILITY_TRUSTED_CALLERS", "");
    expect((await createHealthRoute(capability)().json()).configured.callerAuth).toBe(false);
    vi.stubEnv("CAPABILITY_TRUSTED_CALLERS", `${TEAM}/agent-hub`);
    const body = await createHealthRoute(capability)().json();
    expect(body).toMatchObject({ status: "ok", kit: "1.1.0", configured: { callerAuth: true } });
    expect(JSON.stringify(body)).not.toContain(TEAM);
  });
});
