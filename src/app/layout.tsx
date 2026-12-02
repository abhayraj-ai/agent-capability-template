import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Example Capability",
  description: "An agent capability that plugs into agent-hub over MCP.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", lineHeight: 1.6, margin: 0 }}>{children}</body>
    </html>
  );
}
