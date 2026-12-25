import { useState } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";

export const SKILL_URL = "https://onco.jlast.io/skill.md";
export const MCP_URL = "https://onco.jlast.io/mcp";

// The text a person pastes into an agent. Keep it self-contained: an agent that has only this paragraph
// can still find the skill, the tools and the rules for what it may send.
export const AGENT_PROMPT = `Use the public OnCo oncology evidence graph to help answer my question.

1. Read the skill at ${SKILL_URL} and follow it.
2. Connect to the OnCo MCP server at ${MCP_URL}. It needs no key. If you cannot add MCP servers, call the same tools as JSON-RPC over HTTP POST to that URL, as the skill shows.
3. Search and open claims, objections, paper results and decision models before you answer. Save your own inference and decision comparison with create_claim and create_decision, and give me the session id.
4. Use only public or synthetic details. Never send my name, dates of birth, record numbers or other identifiers to OnCo.
5. Answer in plain language. Cite the underlying papers, say what the evidence does not cover, and finish with the one question I should ask my care team.

My question and chart (remove anything that identifies me):
`;

export function GettingStarted() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(AGENT_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* The prompt is also selectable on the page. */
    }
  };
  return (
    <section className="land-section land-start" id="getting-started" aria-labelledby="land-start-title">
      <div className="shell">
        <div className="land-section-head">
          <div className="kicker">Getting started</div>
          <h2 id="land-start-title">Bring Claude and connect it to the OnCo evidence graph.</h2>
          <p className="land-lede">
            OnCo does not run on-site model answers. Bring your own Claude session, load the OnCo skill (
            <code>{SKILL_URL}</code>), and connect to our Convex-backed public tools at <code>{MCP_URL}</code>.
            Reading needs no account or key, and Claude can save its own claims and decisions to a session while it
            works. Saved drafts are never reviewed or added to OnCo, so send only public or synthetic details.
          </p>
        </div>
        <div className="start-grid">
          <div className="start-prompt">
            <div className="start-prompt-bar">
              <span>Prompt for Claude</span>
              <button type="button" className="start-copy" onClick={copy} aria-live="polite">
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? "Copied" : "Copy prompt"}
              </button>
            </div>
            <pre tabIndex={0}>{AGENT_PROMPT}</pre>
          </div>
          <ul className="start-links">
            <li>
              <a href="/docs/skills/use-onco-graph">
                Install the OnCo skill <ArrowRight size={13} aria-hidden="true" />
              </a>
              <span>
                Hosted at <code>{SKILL_URL}</code> — how Claude searches claims, weighs objections and reads paper
                results.
              </span>
            </li>
            <li>
              <code>claude mcp add --transport http onco {MCP_URL}</code>
              <span>Connect Claude Code to our Convex-backed MCP tools. Any MCP client can use the same URL.</span>
            </li>
            <li>
              <a href="/evals/examples">
                See Claude answer patient charts <ArrowRight size={13} aria-hidden="true" />
              </a>
              <span>Synthetic charts, the exact prompts, the latest responses and every tool call.</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
