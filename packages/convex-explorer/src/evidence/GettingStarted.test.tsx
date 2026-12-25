import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AGENT_PROMPT, GettingStarted, MCP_URL, SKILL_URL } from "./GettingStarted";

describe("GettingStarted", () => {
  it("gives an agent the skill, the endpoint and the privacy rule", () => {
    expect(AGENT_PROMPT).toContain(SKILL_URL);
    expect(AGENT_PROMPT).toContain(MCP_URL);
    expect(AGENT_PROMPT).toMatch(/public or synthetic/);
    const html = renderToStaticMarkup(<GettingStarted />);
    expect(html).toContain('id="getting-started"');
    expect(html).toContain("Bring Claude");
    expect(html).toContain(SKILL_URL);
    expect(html).toContain('href="/evals/examples"');
    expect(html).toContain("claude mcp add --transport http onco " + MCP_URL);
  });
});
