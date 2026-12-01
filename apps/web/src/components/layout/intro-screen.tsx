import type { CSSProperties } from "react";

/**
 * Runs in <head> before first paint: play the intro on the first visit of a
 * browser session, skip it afterwards and whenever reduced motion is on.
 * Removes itself (data-intro="done") once the curtains have opened.
 */
export const INTRO_SCRIPT = `(function(){var d=document.documentElement;try{
var reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if(reduce||sessionStorage.getItem("rf-intro")){d.dataset.intro="seen";return}
sessionStorage.setItem("rf-intro","1");d.dataset.intro="playing";
setTimeout(function(){d.dataset.intro="done"},2300);
}catch(e){d.dataset.intro="seen"}})();`;

/**
 * First-visit loading screen: the ten score bars rise like a level meter, the
 * wordmark arrives, then the screen opens like cinema curtains onto the page.
 * Pure CSS (see globals.css), so it plays before JavaScript and never delays
 * the real page, which renders underneath.
 */
export function IntroScreen() {
  return (
    <div aria-hidden className="intro dark pointer-events-none fixed inset-0 z-[100]">
      <div className="intro-curtain" data-side="top" />
      <div className="intro-curtain" data-side="bottom" />
      <div className="intro-content text-foreground absolute inset-0 flex flex-col items-center justify-center gap-6">
        <div className="flex h-16 items-end gap-[5px]">
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={i}
              className="intro-bar w-[7px] rounded-full"
              style={
                {
                  height: `${30 + i * 7.5}%`,
                  background: `var(--score-${i + 1})`,
                  "--n": i,
                } as CSSProperties
              }
            />
          ))}
        </div>
        <span className="intro-word font-display text-6xl">RateFlix</span>
      </div>
    </div>
  );
}
