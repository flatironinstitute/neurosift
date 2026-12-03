import wordmarkLg from "../../assets/logo/wordmark.svg";
import wordmarkSm from "../../assets/logo/wordmark-sm.svg";
import "./Wordmark.css";

/** The Fold wordmark as drawn: large on the home page, small in the app bar. */
export const Wordmark = ({ size }: { size: "lg" | "sm" }) => (
  <span className={`wordmark wordmark--${size}`} aria-hidden="true">
    <img src={size === "lg" ? wordmarkLg : wordmarkSm} alt="" />
  </span>
);
