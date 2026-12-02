"use client";

import { INTRO_SCRIPT } from "./intro-screen";

/**
 * The intro's pre-paint script, emitted only in the server HTML.
 *
 * It has to be a real inline <script> (next/script's beforeInteractive defers
 * inline code until Next's runtime loads, which is after first paint). In the
 * browser this renders nothing: React skips unmatched tags inside <head> during
 * hydration, so the client tree never creates a <script> element, which React
 * warns about ("Scripts inside React components are never executed...").
 */
export function IntroScript() {
  if (typeof window !== "undefined") return null;
  return <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />;
}
