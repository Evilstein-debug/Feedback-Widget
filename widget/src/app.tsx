import type { ComponentChild } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { MessageSquare, X, Check, Loader2 } from "lucide-preact";
import { feedbackSchema, type FeedbackInput } from "./schema";
import { usePresence, useId } from "./presence";
import { Select } from "./select";
import * as ui from "./ui";

/*
 * The one and only Sayback feedback widget: embedded on customer sites and
 * loaded by the Sayback site itself (client/components/feedback-widget.tsx
 * just injects this script). Styling follows the site's shadcn/ui design
 * system; see ui.ts.
 */

interface AppProps {
  projectKey: string;
}

type FieldErrors = Partial<Record<keyof FeedbackInput, string>>;

const TYPE_OPTIONS = [
  { value: "BUG", label: "Bug Report" },
  { value: "FEATURE", label: "Feature Request" },
  { value: "OTHER", label: "General / Other" },
] as const;

const EMPTY_FORM: FeedbackInput = { userName: "", userEmail: "", type: "OTHER", message: "" };

// Resolved while the <script> is executing, when document.currentScript is set.
const API_BASE = getApiBase();

function getApiBase(): string {
  const current = document.currentScript;
  if (current instanceof HTMLScriptElement && current.src) {
    return new URL(current.src).origin;
  }
  const widgetScript = [...document.querySelectorAll<HTMLScriptElement>("script[src]")].find((s) =>
    s.src.includes("widget.js"),
  );
  return widgetScript ? new URL(widgetScript.src).origin : window.location.origin;
}

function validate(values: FeedbackInput) {
  const result = feedbackSchema.safeParse(values);
  if (result.success) return { data: result.data, errors: {} as FieldErrors };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof FeedbackInput;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return { data: null, errors };
}

export function App({ projectKey }: AppProps) {
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [values, setValues] = useState<FeedbackInput>(EMPTY_FORM);
  // Latest values, updated synchronously so back-to-back events never read a
  // stale render (react-hook-form on the site reads live field values too).
  const valuesRef = useRef<FeedbackInput>(EMPTY_FORM);
  const submittedRef = useRef(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [selectOpen, setSelectOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const presence = usePresence(open, contentRef);
  const id = useId("sayback-feedback");

  const closePopover = (refocusTrigger: boolean) => {
    setOpen(false);
    if (refocusTrigger) triggerRef.current?.focus({ preventScroll: true });
  };

  // On open, focus the first field (Radix FocusScope behaviour).
  useEffect(() => {
    if (open) contentRef.current?.querySelector<HTMLElement>("input, button, textarea")?.focus({ preventScroll: true });
  }, [open]);

  // Dismiss on outside pointerdown / Escape, like a non-modal Radix popover.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (selectOpen) return; // The open select is the top layer; it handles this.
      if (!e.composedPath().includes(rootRef.current!)) closePopover(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !selectOpen) closePopover(true);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, selectOpen]);

  const setForm = (next: FeedbackInput) => {
    valuesRef.current = next;
    setValues(next);
  };

  const update = <K extends keyof FeedbackInput>(field: K, value: FeedbackInput[K]) => {
    const next = { ...valuesRef.current, [field]: value };
    setForm(next);
    if (submittedRef.current) setErrors(validate(next).errors);
  };

  const onSubmit = async (e: Event) => {
    e.preventDefault();
    // Like react-hook-form's defaults: validate on submit, then re-validate on change.
    submittedRef.current = true;
    const { data, errors: fieldErrors } = validate(valuesRef.current);
    setErrors(fieldErrors);
    if (!data) {
      const firstInvalid = (Object.keys(fieldErrors) as (keyof FeedbackInput)[])[0];
      contentRef.current?.querySelector<HTMLElement>(`#${id}-${firstInvalid}`)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/widget/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectKey, ...data }),
      });
      if (!res.ok) {
        // Show the server's per-field validation messages under the fields.
        const body = await res.json().catch(() => null);
        if (res.status === 400 && body?.fields) {
          const serverErrors: FieldErrors = {};
          for (const key of Object.keys(EMPTY_FORM) as (keyof FeedbackInput)[]) {
            if (body.fields[key]) serverErrors[key] = body.fields[key];
          }
          if (Object.keys(serverErrors).length) {
            setErrors(serverErrors);
            return;
          }
        }
        throw new Error(body?.error || "Failed to submit feedback");
      }

      setSuccess(true);
      setForm(EMPTY_FORM);
      submittedRef.current = false;
      setErrors({});
      setTimeout(() => {
        setSuccess(false);
        setOpen(false);
      }, 2000);
    } catch (error) {
      console.error("Error submitting feedback:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  /** FormItem > FormLabel + FormControl + FormMessage, as in shadcn's form.tsx. */
  const field = (name: keyof FeedbackInput, labelText: string, control: (a11y: ControlA11y) => ComponentChild) => {
    const error = errors[name];
    const controlId = `${id}-${name}`;
    const messageId = `${controlId}-message`;
    return (
      <div data-slot="form-item" class={ui.formItem}>
        <label data-slot="form-label" data-error={!!error} class={ui.label} for={controlId}>
          {labelText}
        </label>
        {control({ id: controlId, "aria-invalid": !!error, "aria-describedby": error ? messageId : undefined })}
        {error && (
          <p data-slot="form-message" id={messageId} class={ui.formMessage}>
            {error}
          </p>
        )}
      </div>
    );
  };

  return (
    <div ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={open ? "Close feedback form" : "Send feedback"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={`${id}-content`}
        data-state={open ? "open" : "closed"}
        data-slot="popover-trigger"
        class={ui.cn(ui.buttonIcon, "fixed bottom-4 right-4 h-12 w-12 rounded-md shadow-lg z-50", "z-[2147483000]")}
        onClick={() => (open ? closePopover(false) : setOpen(true))}
      >
        {open ? <X class="h-6 w-6" /> : <MessageSquare class="h-6 w-6" />}
      </button>

      {presence.isPresent && (
        // Placed where Radix positions it on the site: side="top", align="end",
        // sideOffset={10} above the 48px trigger (bottom-4), plus mr-4 / mb-2.
        <div
          ref={contentRef}
          id={`${id}-content`}
          role="dialog"
          data-slot="popover-content"
          data-state={presence.state}
          data-side="top"
          data-align="end"
          class={ui.cn(ui.popoverContent, "w-80 mr-4 mb-2 p-0", "fixed right-4 bottom-[74px] z-[2147483000]")}
          style={{ "--radix-popover-content-transform-origin": "100% 100%" }}
          onAnimationEnd={presence.onAnimationEnd}
        >
          <div class="p-4 border-b">
            <h4 class="font-medium leading-none">Send Feedback</h4>
            <p class="text-sm text-muted-foreground mt-1">Help us improve by sharing your thoughts.</p>
          </div>
          <div class="p-4">
            {success ? (
              <div class="flex flex-col items-center justify-center py-8 text-green-600 space-y-2">
                <div class="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                  <Check class="h-6 w-6 text-green-600" />
                </div>
                <p class="text-sm font-medium text-center">Feedback sent successfully!</p>
              </div>
            ) : (
              <form onSubmit={onSubmit} class="space-y-4" noValidate>
                {field("userName", "Name (Optional)", (a11y) => (
                  <input
                    {...a11y}
                    data-slot="input"
                    class={ui.input}
                    placeholder="Your name"
                    value={values.userName}
                    onInput={(e) => update("userName", e.currentTarget.value)}
                  />
                ))}
                {field("userEmail", "Email (Optional)", (a11y) => (
                  <input
                    {...a11y}
                    data-slot="input"
                    class={ui.input}
                    placeholder="name@example.com"
                    value={values.userEmail}
                    onInput={(e) => update("userEmail", e.currentTarget.value)}
                  />
                ))}
                {field("type", "Type", (a11y) => (
                  <Select
                    id={a11y.id}
                    invalid={a11y["aria-invalid"]}
                    describedBy={a11y["aria-describedby"]}
                    value={values.type}
                    options={TYPE_OPTIONS}
                    onValueChange={(v) => update("type", v as FeedbackInput["type"])}
                    onOpenChange={setSelectOpen}
                  />
                ))}
                {field("message", "Message", (a11y) => (
                  <textarea
                    {...a11y}
                    data-slot="textarea"
                    class={ui.cn(ui.textarea, "resize-none min-h-[80px]")}
                    placeholder="Tell us what's on your mind..."
                    value={values.message}
                    onInput={(e) => update("message", e.currentTarget.value)}
                  />
                ))}
                <button
                  type="submit"
                  data-slot="button"
                  class={ui.cn(ui.buttonDefault, "w-full")}
                  disabled={isSubmitting}
                >
                  {isSubmitting && <Loader2 class="mr-2 h-4 w-4 animate-spin" />}
                  Submit Feedback
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface ControlA11y {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
}
