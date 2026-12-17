import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/components/chat/MessageActions", () => ({ MessageActions: () => null }));
vi.mock("@/components/ui/scroll-area", async () => {
  const React = await import("react");
  return { ScrollArea: React.forwardRef((p: any, ref: any) => <div ref={ref}>{p.children}</div>) };
});
const invoke = vi.fn();
vi.mock("@/lib/invokeEdgeFunction", () => ({ invokeEdgeFunction: (...a: any[]) => invoke(...a) }));

import StudyChatPanel from "@/components/study-engine/StudyChatPanel";

describe("study assistant history", () => {
  beforeEach(() => {
    localStorage.clear();
    invoke.mockReset();
    invoke.mockResolvedValue({ data: { reply: "Answer about the verse" }, error: null });
    Element.prototype.scrollTo = () => {};
  });

  const ask = async (text: string) => {
    fireEvent.change(screen.getByLabelText("Ask the study assistant"), { target: { value: text } });
    await act(async () => { fireEvent.click(screen.getByLabelText("Send")); });
  };

  it("keeps the conversation when another verse is selected, and marks the change", async () => {
    const { rerender } = render(<StudyChatPanel variant="mobile" scope="reader" context={{ book: "John", chapter: 3, verse_reference: "John 3:16" }} />);
    await ask("What does so loved mean?");
    await waitFor(() => screen.getByText("Answer about the verse"));

    rerender(<StudyChatPanel variant="mobile" scope="reader" context={{ book: "John", chapter: 3, verse_reference: "John 3:5" }} />);
    expect(screen.getByText("What does so loved mean?")).toBeTruthy();
    expect(screen.getByText("Answer about the verse")).toBeTruthy();

    await ask("And born of water?");
    await waitFor(() => expect(screen.getAllByText("Answer about the verse")).toHaveLength(2));
    expect(screen.getByText("John 3:5")).toBeTruthy(); // the marker
    // The second question went with the first exchange.
    expect(invoke.mock.calls[1][1].messages).toHaveLength(3);
  });

  it("survives the panel closing and reopening, until Clear", async () => {
    const ctx = { book: "Romans", chapter: 5 };
    const first = render(<StudyChatPanel variant="mobile" scope="reader" context={ctx} />);
    await ask("Summarise Romans 5");
    await waitFor(() => screen.getByText("Answer about the verse"));
    first.unmount();

    render(<StudyChatPanel variant="mobile" scope="reader" context={ctx} />);
    expect(screen.getByText("Summarise Romans 5")).toBeTruthy();
    fireEvent.click(screen.getByTitle("Clear the whole conversation"));
    expect(screen.queryByText("Summarise Romans 5")).toBeNull();
    expect(localStorage.getItem("mos-study-chat:reader:u1")).toBeNull();
  });

  it("keeps the Reader and the Study Engine apart", async () => {
    render(<StudyChatPanel variant="mobile" scope="reader" context={{ book: "John", chapter: 1 }} />);
    await ask("In the beginning?");
    await waitFor(() => screen.getByText("Answer about the verse"));
    expect(localStorage.getItem("mos-study-chat:study:u1")).toBeNull();
  });
});
