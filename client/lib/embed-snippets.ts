/**
 * Copy-paste install instructions for the embeddable feedback widget, per
 * framework. Shown in the dashboard's "Show Code" dialog.
 */

/** Where the production API server serves /widget.js. */
export const WIDGET_ORIGIN =
  process.env.NEXT_PUBLIC_WIDGET_ORIGIN || "https://feedback-widget-h9cr.onrender.com"

export interface SnippetStep {
  /** File to create or edit, shown above the code block. */
  file: string
  /** One-line instruction for this step. */
  note: string
  code: string
}

export interface FrameworkSnippet {
  id: string
  label: string
  steps: SnippetStep[]
}

const reactTypes = `import type { DetailedHTMLProps, HTMLAttributes } from "react"

// Lets TypeScript accept the <feedback-widget> custom element in JSX.
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "feedback-widget": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        "project-key": string
      }
    }
  }
}`

export function getEmbedSnippets(projectKey: string): FrameworkSnippet[] {
  const src = `${WIDGET_ORIGIN}/widget.js`

  return [
    {
      id: "html",
      label: "HTML / JS",
      steps: [
        {
          file: "index.html",
          note: "Paste just before the closing </body> tag of every page that should show the widget.",
          code: `<script src="${src}" defer></script>
<feedback-widget project-key="${projectKey}"></feedback-widget>`,
        },
      ],
    },
    {
      id: "react",
      label: "React",
      steps: [
        {
          file: "src/FeedbackWidget.tsx",
          note: "Create this component. It loads the widget script once and renders the widget.",
          code: `import { useEffect } from "react"

const WIDGET_SRC = "${src}"

export function FeedbackWidget() {
  useEffect(() => {
    if (document.querySelector(\`script[src="\${WIDGET_SRC}"]\`)) return
    const script = document.createElement("script")
    script.src = WIDGET_SRC
    script.async = true
    document.body.appendChild(script)
  }, [])

  return <feedback-widget project-key="${projectKey}" />
}`,
        },
        {
          file: "src/App.tsx",
          note: "Render it once, at the root of your app.",
          code: `import { FeedbackWidget } from "./FeedbackWidget"

export default function App() {
  return (
    <>
      {/* ...your app */}
      <FeedbackWidget />
    </>
  )
}`,
        },
        {
          file: "src/feedback-widget.d.ts",
          note: "TypeScript only: declare the custom element. Skip this file in JavaScript projects.",
          code: reactTypes,
        },
      ],
    },
    {
      id: "nextjs",
      label: "Next.js",
      steps: [
        {
          file: "app/layout.tsx",
          note: "Add the script and the widget to your root layout's <body> (App Router).",
          code: `import Script from "next/script"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script src="${src}" strategy="afterInteractive" />
        <feedback-widget project-key="${projectKey}" />
      </body>
    </html>
  )
}`,
        },
        {
          file: "feedback-widget.d.ts",
          note: "TypeScript only: declare the custom element (put it in your project root).",
          code: reactTypes,
        },
      ],
    },
    {
      id: "vue",
      label: "Vue",
      steps: [
        {
          file: "index.html",
          note: "Load the widget script inside <head>.",
          code: `<script src="${src}" defer></script>`,
        },
        {
          file: "src/App.vue",
          note: "Place the widget once in your root component's template.",
          code: `<template>
  <!-- ...your app -->
  <feedback-widget project-key="${projectKey}"></feedback-widget>
</template>`,
        },
        {
          file: "vite.config.ts",
          note: "Tell Vue that <feedback-widget> is a custom element, not a Vue component.",
          code: `import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue"

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === "feedback-widget",
        },
      },
    }),
  ],
})`,
        },
      ],
    },
    {
      id: "nuxt",
      label: "Nuxt",
      steps: [
        {
          file: "nuxt.config.ts",
          note: "Load the script on every page and mark <feedback-widget> as a custom element.",
          code: `export default defineNuxtConfig({
  app: {
    head: {
      script: [{ src: "${src}", defer: true }],
    },
  },
  vue: {
    compilerOptions: {
      isCustomElement: (tag) => tag === "feedback-widget",
    },
  },
})`,
        },
        {
          file: "app.vue",
          note: "Place the widget once in your root component.",
          code: `<template>
  <NuxtPage />
  <feedback-widget project-key="${projectKey}"></feedback-widget>
</template>`,
        },
      ],
    },
  ]
}
