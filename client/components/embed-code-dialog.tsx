"use client"

import { useMemo, useState } from "react"
import { Check, Code2, Copy } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { getEmbedSnippets } from "@/lib/embed-snippets"

export function EmbedCodeDialog({ projectKey }: { projectKey: string }) {
    const snippets = useMemo(() => getEmbedSnippets(projectKey), [projectKey])
    const [activeId, setActiveId] = useState(snippets[0].id)
    const [copiedKey, setCopiedKey] = useState<string | null>(null)
    const active = snippets.find((s) => s.id === activeId) ?? snippets[0]

    const copy = async (text: string, key: string) => {
        try {
            await navigator.clipboard.writeText(text)
            setCopiedKey(key)
            toast.success("Code copied to clipboard")
            setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 2000)
        } catch {
            toast.error("Couldn't copy. Select the code and copy it manually.")
        }
    }

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                    <Code2 className="h-4 w-4" />
                    Show Code
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader className="min-w-0">
                    <DialogTitle>Embed Code</DialogTitle>
                    <DialogDescription>
                        Pick your framework, then add each snippet to the file shown.
                    </DialogDescription>
                </DialogHeader>

                <div
                    role="tablist"
                    aria-label="Framework"
                    className="flex w-full min-w-0 gap-1 overflow-x-auto rounded-lg bg-muted p-1"
                >
                    {snippets.map((s) => (
                        <button
                            key={s.id}
                            type="button"
                            role="tab"
                            id={`embed-tab-${s.id}`}
                            aria-selected={s.id === active.id}
                            aria-controls={`embed-panel-${s.id}`}
                            onClick={() => setActiveId(s.id)}
                            className={cn(
                                "shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                                s.id === active.id
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>

                <div
                    role="tabpanel"
                    id={`embed-panel-${active.id}`}
                    aria-labelledby={`embed-tab-${active.id}`}
                    className="min-w-0 max-h-[60vh] space-y-5 overflow-y-auto pr-1"
                >
                    {active.steps.map((step, i) => {
                        const key = `${active.id}:${i}`
                        return (
                            <div key={key} className="min-w-0 space-y-2">
                                <div className="flex items-baseline gap-2">
                                    {active.steps.length > 1 && (
                                        <span className="text-xs font-medium text-muted-foreground">
                                            {i + 1}.
                                        </span>
                                    )}
                                    <div className="min-w-0">
                                        <code className="font-mono text-sm font-medium">{step.file}</code>
                                        <p className="text-sm text-muted-foreground">{step.note}</p>
                                    </div>
                                </div>
                                <div className="relative">
                                    <pre className="overflow-x-auto rounded-lg border bg-muted p-4 pr-12 font-mono text-sm">
                                        <code>{step.code}</code>
                                    </pre>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        aria-label={`Copy ${step.file}`}
                                        className="absolute top-2 right-2 h-8 w-8 hover:bg-background"
                                        onClick={() => copy(step.code, key)}
                                    >
                                        {copiedKey === key ? (
                                            <Check className="h-4 w-4 text-green-500" />
                                        ) : (
                                            <Copy className="h-4 w-4" />
                                        )}
                                    </Button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </DialogContent>
        </Dialog>
    )
}
