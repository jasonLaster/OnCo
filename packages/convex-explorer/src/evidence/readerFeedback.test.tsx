import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";

const mockUseQuery = vi.fn();
const mockUseMutation = vi.fn();
vi.mock("convex/react", () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
  useMutation: (...args: unknown[]) => mockUseMutation(...args),
}));

import {
  FEEDBACK_NOTE_MAX,
  getOrCreateFeedbackClientKey,
  READER_FEEDBACK_CATEGORIES,
  ReaderFeedbackModal,
  ReaderFeedbackProvider,
} from "./ReaderFeedback";

describe("In-app private ReaderFeedback UI", () => {
  beforeEach(() => {
    mockUseQuery.mockReset();
    mockUseMutation.mockReset();
    mockUseMutation.mockReturnValue(vi.fn());
  });

  it("fires 0 Convex queries and 0 mutation hooks on initial closed mount", () => {
    const html = renderToStaticMarkup(
      <ReaderFeedbackProvider>
        <div>Page body</div>
      </ReaderFeedbackProvider>,
    );
    expect(html).toContain("Page body");
    expect(html).not.toContain("reader-feedback-modal");
    expect(mockUseQuery).not.toHaveBeenCalled();
    expect(mockUseMutation).not.toHaveBeenCalled();
  });

  it("renders pre-filled context, privacy warning, honeypot, char counter, and zero contact fields", () => {
    const html = renderToStaticMarkup(
      <ReaderFeedbackModal
        draft={{
          surface: "trial-spec",
          pageUrl: "/trials/impower110",
          recordKind: "Trial",
          recordId: "impower110",
          recordLabel: "IMpower110",
          nctId: "NCT02409342",
          fieldPath: "eligibility.ecog",
          trustTier: "Audited",
          displayedValue: "ECOG 0-1",
          quote: "ECOG performance status of 0 or 1",
          defaultCategory: "eligibility-edge-case",
        }}
        onClose={() => {}}
      />,
    );

    expect(mockUseQuery).not.toHaveBeenCalled();
    expect(mockUseMutation).toHaveBeenCalledWith(api.submitFeedback);

    // Pre-filled read-only context
    expect(html).toContain("/trials/impower110");
    expect(html).toContain("IMpower110");
    expect(html).toContain("NCT02409342");
    expect(html).toContain("eligibility.ecog");
    expect(html).toContain("ECOG 0-1");
    expect(html).toContain("ECOG performance status of 0 or 1");

    // Prominent privacy warning
    expect(html).toContain(
      "Please do not include personal or health details (no names, contact info, or medical records).",
    );

    // Character counter
    expect(html).toContain(`0 / ${FEEDBACK_NOTE_MAX}`);

    // All categories present
    for (const cat of READER_FEEDBACK_CATEGORIES) {
      expect(html).toContain(cat.label);
    }

    // Hidden honeypot input
    expect(html).toContain('name="website"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('tabindex="-1"');

    // No contact fields
    expect(html).not.toMatch(/type="email"|name="email"|name="phone"|name="name"/i);
  });

  it("generates a stable, non-empty anonymous client key", () => {
    const key = getOrCreateFeedbackClientKey();
    expect(key).toMatch(/^[a-zA-Z0-9_-]{8,64}$/);
  });
});
