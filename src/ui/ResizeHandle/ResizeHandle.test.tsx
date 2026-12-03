// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResizeHandle } from "./ResizeHandle";

afterEach(cleanup);

const setup = (value = 400) => {
  const onChange = vi.fn();
  const onReset = vi.fn();
  render(
    <ResizeHandle
      label="Resize Sift AI"
      value={value}
      min={360}
      max={638}
      side="after"
      onChange={onChange}
      onReset={onReset}
    />,
  );
  const handle = screen.getByRole("separator", { name: "Resize Sift AI" });
  return { handle, onChange, onReset };
};

describe("ResizeHandle", () => {
  it("is a focusable vertical separator whose value is the width", () => {
    const { handle } = setup();
    expect(handle.getAttribute("aria-orientation")).toBe("vertical");
    expect(handle.getAttribute("aria-valuenow")).toBe("400");
    expect(handle.getAttribute("aria-valuemin")).toBe("360");
    expect(handle.getAttribute("aria-valuemax")).toBe("638");
    expect(handle.tabIndex).toBe(0);
  });

  it("changes the width with the arrow keys, Home and End", () => {
    const { handle, onChange } = setup();
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(416);
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(384);
    fireEvent.keyDown(handle, { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith(360);
    fireEvent.keyDown(handle, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith(638);
    fireEvent.keyDown(handle, { key: "Tab" });
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it("goes back to the default on double-click", () => {
    const { handle, onReset } = setup();
    fireEvent.doubleClick(handle);
    expect(onReset).toHaveBeenCalledOnce();
  });
});
