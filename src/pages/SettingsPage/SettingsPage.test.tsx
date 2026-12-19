// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import SettingsPage from "./SettingsPage";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
// jsdom has no scrollIntoView, which Tabs calls to keep the selected tab in view.
Element.prototype.scrollIntoView = () => {};

describe("SettingsPage", () => {
  it("shows the keys saved in this browser", () => {
    localStorage.setItem("dandiApiKey", "saved-dandi");
    localStorage.setItem("emberApiKey", "saved-ember");
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    );
    expect(
      (screen.getByLabelText("DANDI API key") as HTMLInputElement).value,
    ).toBe("saved-dandi");
    expect(
      (screen.getByLabelText("DANDI sandbox API key") as HTMLInputElement)
        .value,
    ).toBe("");
    expect(
      (screen.getByLabelText("EMBER API key") as HTMLInputElement).value,
    ).toBe("saved-ember");
  });

  it("saves each key as it's typed, under the names the API requests read", () => {
    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>,
    );
    const type = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    type("DANDI API key", "a");
    type("DANDI sandbox API key", "b");
    type("EMBER API key", "c");
    expect(localStorage.getItem("dandiApiKey")).toBe("a");
    expect(localStorage.getItem("dandiStagingApiKey")).toBe("b");
    expect(localStorage.getItem("emberApiKey")).toBe("c");
    expect(screen.getByText("Reload to use the new key")).toBeTruthy();
  });

  it("opens the Display tab from ?tab=display", () => {
    render(
      <MemoryRouter initialEntries={["/settings?tab=display"]}>
        <SettingsPage />
      </MemoryRouter>,
    );
    expect(
      screen
        .getByRole("tab", { name: "Display" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: "API keys" }));
    expect(
      screen
        .getByRole("tab", { name: "API keys" })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("goes back to the page that opened Settings once a key is typed", () => {
    render(
      <MemoryRouter initialEntries={["/settings?return=%2Fdandiset%2F000673"]}>
        <SettingsPage />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("DANDI API key"), {
      target: { value: "new" },
    });
    expect(
      screen.getByRole("button", { name: "Back to the page" }),
    ).toBeTruthy();
  });
});
