import type { DetailedHTMLProps, HTMLAttributes } from "react"

// <feedback-widget> custom element defined by the embeddable widget script.
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "feedback-widget": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        "project-key": string
      }
    }
  }
}
