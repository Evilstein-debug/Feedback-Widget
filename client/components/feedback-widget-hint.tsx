/**
 * Floating callout pointing at the global <FeedbackWidget /> button.
 *
 * The outer box mirrors the widget button exactly (fixed, bottom-4 right-4,
 * 48x48), so the arrow is positioned relative to the button itself rather
 * than guessed viewport offsets. Keep these in sync with the trigger in
 * widget/src/app.tsx (the embeddable widget the site loads).
 *
 * Render it only on pages where the hint should appear (the landing page).
 * Hidden below the `sm` breakpoint to keep small screens uncluttered.
 */
export function FeedbackWidgetHint() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-4 right-4 z-40 hidden h-12 w-12 sm:block"
    >
      {/* React 19 hoists this into <head>, so the font only loads on pages
          that render the hint. Single-page loading is intentional here. */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Geist+Pixel&display=swap"
        precedence="default"
      />
      {/* The SVG alone sizes this box, so its right edge (and the arrow tip)
          hugs the button's left edge; the tip sits 6px above the SVG's bottom,
          lining up with the button's vertical center. The label is centered
          above the arrow's starting point. */}
      <div className="absolute bottom-[18px] right-full mr-1 animate-in fade-in slide-in-from-bottom-2 duration-700 delay-500 fill-mode-both">
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 pb-0.5 text-center font-pixel leading-tight text-neutral-400">
          <p className="whitespace-nowrap text-sm">
            The actual feedback widget
          </p>
          <p className="whitespace-nowrap text-xs">
            Embed this on your own website
          </p>
        </div>

        {/* Dashed arrow with a loop, ending pointing right at the button */}
        <svg
          viewBox="0 0 96 76"
          fill="none"
          className="block h-[76px] w-[96px] text-neutral-400"
        >
          <path
            d="M48 4 C 44 24, 22 34, 26 48 C 30 60, 50 56, 46 44 C 42 32, 24 44, 34 60 C 42 72, 70 72, 90 70"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="4 4"
          />
          <path
            d="M84 65 L 91 70 L 84 75"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}
