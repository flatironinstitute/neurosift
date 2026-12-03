import { useSyncExternalStore, type ReactNode } from "react";
import { Button } from "../Button/Button";
import type { IconName } from "../Icon/Icon";
import { Menu, type MenuGroup } from "../Menu/Menu";
import { Tooltip } from "../Tooltip/Tooltip";
import "../base.css";
import "./Navigation.css";

export interface AppBarLink {
  label: string;
  href: string;
  icon?: IconName;
  /** Icon only: the label becomes the name and a tooltip. */
  iconOnly?: boolean;
  /** Icon only when the window is narrow, so every action still fits. */
  collapses?: boolean;
  external?: boolean;
}

/** An action that opens a menu of choices instead of a page. */
export interface AppBarMenu {
  label: string;
  menu: MenuGroup[];
  icon?: IconName;
  collapses?: boolean;
}

export type AppBarAction = AppBarLink | AppBarMenu;

interface AppBarProps {
  homeHref: string;
  /** The mark beside the name; decorative, since the link is named. */
  logo: ReactNode;
  /** Drawn lettering shown in place of the typed name, which stays the link's text. */
  wordmark?: ReactNode;
  name?: string;
  actions: AppBarAction[];
}

const NARROW = "(width <= 768px)";

function useNarrow() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(NARROW);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
}

/** The whole tool's bar: the name links home, and labeled actions sit on the right. */
export function AppBar({
  homeHref,
  logo,
  wordmark,
  name = "Neurosift",
  actions,
}: AppBarProps) {
  const narrow = useNarrow();
  return (
    <header className="ns-app-bar">
      <a
        className={`ns-app-bar-home${wordmark ? " ns-app-bar-home--wordmark" : ""}`}
        href={homeHref}
      >
        <span className="ns-app-bar-logo" aria-hidden="true">
          {logo}
        </span>
        {wordmark && (
          <span className="ns-app-bar-wordmark" aria-hidden="true">
            {wordmark}
          </span>
        )}
        <span className={wordmark ? "ns-visually-hidden" : "ns-app-bar-name"}>
          {name}
        </span>
      </a>
      <div className="ns-app-bar-actions">
        {actions.map((action) => {
          if ("menu" in action) {
            const { label, menu, icon, collapses } = action;
            return (
              <Menu
                key={label}
                label={label}
                groups={menu}
                icon={icon}
                iconOnly={collapses && narrow}
                variant="ghost"
              />
            );
          }
          const {
            label,
            href,
            icon,
            iconOnly: always,
            collapses,
            external,
          } = action;
          const iconOnly = always || (collapses && narrow);
          const link = (
            <Button
              key={label}
              href={href}
              variant="ghost"
              icon={icon}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
              aria-label={iconOnly ? label : undefined}
            >
              {iconOnly ? (
                <span className="ns-visually-hidden">{label}</span>
              ) : (
                label
              )}
            </Button>
          );
          return iconOnly ? (
            <Tooltip key={label} label={label} placement="bottom">
              {link}
            </Tooltip>
          ) : (
            link
          );
        })}
      </div>
    </header>
  );
}
