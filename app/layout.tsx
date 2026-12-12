import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./base.css";
import "./visual.css";
import "./spacetime.css";

export const metadata: Metadata = {
  title: "BriefReady · Event Horizon",
  description: "Trace requirements to the client's words and see what changed between versions.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" data-theme="horizon"><body>{children}</body></html>;
}
