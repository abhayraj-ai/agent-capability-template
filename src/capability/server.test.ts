import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildCapabilityServer, createMcpRoute } from "./kit";
import { analyzeText, capability } from "./server";

const manifest = JSON.parse(readFileSync("capability.json", "utf8"));

async function connect() {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await buildCapabilityServer(capability).connect(serverTransport);
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(clientTransport);
  return client;
}

describe("capability contract", () => {
  it("matches capability.json", async () => {
    expect([capability.id, capability.name, capability.version]).toEqual([manifest.id, manifest.name, manifest.version]);
    const client = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual(manifest.tools.map((tool: { name: string }) => tool.name).sort());
    for (const skill of manifest.skills) {
      const resource = await client.readResource({ uri: `skill://${manifest.id}/${skill.name}` });
      expect(resource.contents[0]).toHaveProperty("text");
    }
  });
});

describe("analyze_text", () => {
  it("counts words and sentences", () => {
    expect(analyzeText("One two. Three four five!")).toMatchObject({ words: 5, sentences: 2, readingMinutes: 1 });
  });

  it("passes the shipped eval cases", async () => {
    const client = await connect();
    const { cases } = JSON.parse(readFileSync("evals/cases.json", "utf8"));
    for (const testCase of cases) {
      const result = await client.callTool({ name: testCase.tool, arguments: testCase.arguments });
      const text = (result.content as Array<{ text?: string }>).map((block) => block.text ?? "").join("\n");
      expect(Boolean(result.isError)).toBe(testCase.expect.isError ?? false);
      for (const needle of testCase.expect.textIncludes ?? []) expect(text).toContain(needle);
    }
  });
});

describe("/api/mcp auth", () => {
  afterEach(() => vi.unstubAllEnvs());
  const request = (authorization?: string) =>
    new Request("https://capability.example.com/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        ...(authorization ? { authorization } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });

  it("fails closed without CAPABILITY_TOKENS and rejects bad tokens", async () => {
    vi.stubEnv("CAPABILITY_TOKENS", "");
    vi.stubEnv("CAPABILITY_TRUSTED_CALLERS", "");
    expect((await createMcpRoute(capability).POST(request("Bearer x"))).status).toBe(503);
    vi.stubEnv("CAPABILITY_TOKENS", "good");
    expect((await createMcpRoute(capability).POST(request("Bearer bad"))).status).toBe(401);
    expect((await createMcpRoute(capability).POST(request())).status).toBe(401);
  });

  it("serves tools/list with a valid token", async () => {
    vi.stubEnv("CAPABILITY_TOKENS", "good");
    const response = await createMcpRoute(capability).POST(request("Bearer good"));
    expect(response.status).toBe(200);
    expect((await response.json()).result.tools[0].name).toBe("analyze_text");
  });
});
