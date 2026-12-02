// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MessageBox } from "./MessageBox";

afterEach(cleanup);

const noop = () => {};

describe("MessageBox", () => {
  it("is a labelled text box with Send inside, Large by default and Extra large on the home", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container, rerender } = render(
      <MessageBox
        label="Message"
        placeholder="Ask Neurosift"
        value=""
        onChange={noop}
        onSend={noop}
      />,
    );
    const box = screen.getByRole("textbox", { name: "Message" });
    expect(box.getAttribute("placeholder")).toBe("Ask Neurosift");
    expect(screen.getByRole("button", { name: "Send" })).toBeTruthy();
    expect(container.firstElementChild?.className).toBe(
      "ns-message-box ns-message-box--lg",
    );
    rerender(
      <MessageBox
        label="Message"
        value=""
        onChange={noop}
        onSend={noop}
        size="xl"
      />,
    );
    expect(container.firstElementChild?.className).toBe(
      "ns-message-box ns-message-box--xl",
    );
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("keeps Send off while the box is empty or only spaces", () => {
    const { rerender } = render(
      <MessageBox label="Message" value="" onChange={noop} onSend={noop} />,
    );
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toHaveProperty("disabled", true);
    rerender(
      <MessageBox label="Message" value="   " onChange={noop} onSend={noop} />,
    );
    expect(send).toHaveProperty("disabled", true);
    rerender(
      <MessageBox label="Message" value="Hi" onChange={noop} onSend={noop} />,
    );
    expect(send).toHaveProperty("disabled", false);
  });

  it("sends on Enter and on Send; Shift+Enter and typing in an input method don't send", () => {
    const onSend = vi.fn();
    render(
      <MessageBox
        label="Message"
        value="Which sessions have units?"
        onChange={noop}
        onSend={onSend}
      />,
    );
    const box = screen.getByRole("textbox");
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    fireEvent.keyDown(box, { key: "Enter", isComposing: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("Which sessions have units?");
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSend).toHaveBeenCalledTimes(2);
  });

  it("reports each change as the new text", () => {
    const onChange = vi.fn();
    render(
      <MessageBox label="Message" value="" onChange={onChange} onSend={noop} />,
    );
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Hello" },
    });
    expect(onChange).toHaveBeenCalledWith("Hello");
  });

  it("shows Send as loading while an answer comes, and doesn't send again, but the box stays editable", () => {
    const onSend = vi.fn();
    render(
      <MessageBox
        label="Message"
        value="And the next question"
        onChange={noop}
        onSend={onSend}
        sending
      />,
    );
    const send = screen.getByRole("button", { name: "Send" });
    expect(send.getAttribute("aria-busy")).toBe("true");
    const box = screen.getByRole("textbox");
    expect(box).toHaveProperty("disabled", false);
    fireEvent.keyDown(box, { key: "Enter" });
    fireEvent.click(send);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("locks the box and Send when disabled, even with text in it", () => {
    const onSend = vi.fn();
    render(
      <MessageBox
        label="Message"
        value="Still here"
        onChange={noop}
        onSend={onSend}
        disabled
      />,
    );
    const box = screen.getByRole("textbox");
    expect(box).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Send" })).toHaveProperty(
      "disabled",
      true,
    );
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onSend).not.toHaveBeenCalled();
  });

  it("names the Send button as asked", () => {
    render(
      <MessageBox
        label="Message"
        value=""
        onChange={noop}
        onSend={noop}
        sendLabel="Ask"
      />,
    );
    expect(screen.getByRole("button", { name: "Ask" })).toBeTruthy();
  });
});
