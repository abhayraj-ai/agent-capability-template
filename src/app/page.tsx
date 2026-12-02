import manifest from "../../capability.json";

export default function Home() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px" }}>
      <h1 style={{ fontSize: 28, marginBottom: 4 }}>{manifest.name}</h1>
      <p>{manifest.description}</p>
      <h2 style={{ fontSize: 20 }}>Tools</h2>
      <ul>
        {manifest.tools.map((tool) => (
          <li key={tool.name}>
            <code>{tool.name}</code>: {tool.summary}
          </li>
        ))}
      </ul>
      <p>
        MCP endpoint: <code>{manifest.mcp.path}</code> (Streamable HTTP, bearer token). Health:{" "}
        <a href={manifest.health.path}>{manifest.health.path}</a>
      </p>
    </main>
  );
}
