import Script from "next/script"

/**
 * Sayback's own feedback widget is the same embeddable Preact widget that
 * customers put on their sites (source: /widget, served by the API server as
 * /widget.js). There's no separate React implementation to keep in sync.
 */

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api"
// The API server serves the built widget at its root, and the widget derives
// its API base from the script's origin.
const WIDGET_SRC = `${new URL(apiUrl).origin}/widget.js`

interface FeedbackWidgetProps {
  projectKey: string
}

export function FeedbackWidget({ projectKey }: FeedbackWidgetProps) {
  return (
    <>
      <Script src={WIDGET_SRC} strategy="afterInteractive" />
      <feedback-widget project-key={projectKey} />
    </>
  )
}
