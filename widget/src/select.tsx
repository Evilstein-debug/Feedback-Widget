import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { Check, ChevronDown } from "lucide-preact";
import { usePresence } from "./presence";
import * as ui from "./ui";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  id: string;
  value: string;
  options: readonly SelectOption[];
  onValueChange: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  invalid?: boolean;
  describedBy?: string;
}

/** Radix keeps the content 10px away from the viewport edges. */
const VIEWPORT_MARGIN = 10;

/**
 * Preact port of the site's shadcn <Select> (Radix Select, item-aligned):
 * the menu opens over the trigger with the selected option lined up on the
 * trigger's text, exactly like on the Sayback site.
 */
export function Select({ id, value, options, onValueChange, onOpenChange, invalid, describedBy }: SelectProps) {
  const [open, setOpenState] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number; origin: string } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const openedWithKeyboard = useRef(false);
  const presence = usePresence(open, contentRef);

  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const selected = options[selectedIndex];
  const listboxId = `${id}-listbox`;

  const setOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
  };

  const close = (refocusTrigger = true) => {
    setOpen(false);
    if (refocusTrigger) triggerRef.current?.focus({ preventScroll: true });
  };

  const items = () => Array.from(contentRef.current?.querySelectorAll<HTMLElement>("[role=option]") ?? []);

  // Item-aligned positioning. Uses offset* metrics (unaffected by the
  // zoom-in transform) so measurements are exact on the very first frame.
  useLayoutEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const content = contentRef.current;
    const item = items()[selectedIndex];
    const itemText = item?.querySelector<HTMLElement>("[data-slot=select-item-text]");
    const valueEl = trigger?.querySelector<HTMLElement>("[data-slot=select-value]");
    if (!trigger || !content || !item || !itemText || !valueEl) return;

    const triggerRect = trigger.getBoundingClientRect();
    const valueLeft = valueEl.getBoundingClientRect().left;
    const itemTop = content.clientTop + item.offsetTop;
    const itemTextLeft = content.clientLeft + item.offsetLeft + itemText.offsetLeft;

    let left = valueLeft - itemTextLeft;
    let top = triggerRect.top + triggerRect.height / 2 - (itemTop + item.offsetHeight / 2);
    left = Math.min(Math.max(VIEWPORT_MARGIN, left), window.innerWidth - VIEWPORT_MARGIN - content.offsetWidth);
    top = Math.min(Math.max(VIEWPORT_MARGIN, top), window.innerHeight - VIEWPORT_MARGIN - content.offsetHeight);

    setPosition({ top, left, origin: `${itemTextLeft}px ${itemTop + item.offsetHeight / 2}px` });

    const target = openedWithKeyboard.current ? item : content;
    target.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    // Keep the last position while closing so the exit animation stays put.
    if (!open) return;
    // Close on outside pointer (composedPath sees through the shadow root).
    const onPointerDown = (e: PointerEvent) => {
      const path = e.composedPath();
      if (!path.includes(contentRef.current!) && !path.includes(triggerRef.current!)) close(false);
    };
    const onResize = () => close(false);
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const choose = (next: string) => {
    onValueChange(next);
    close();
  };

  const onTriggerPointerDown = (e: PointerEvent) => {
    // Radix opens on pointerdown for mouse, on click for touch/pen.
    if (e.button !== 0 || e.pointerType !== "mouse") return;
    e.preventDefault();
    openedWithKeyboard.current = false;
    setOpen(!open);
  };

  const onTriggerClick = (e: MouseEvent) => {
    if ((e as PointerEvent).pointerType === "mouse") return;
    openedWithKeyboard.current = e.detail === 0;
    setOpen(!open);
  };

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if ([" ", "Enter", "ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      openedWithKeyboard.current = true;
      setOpen(true);
    }
  };

  const onContentKeyDown = (e: KeyboardEvent) => {
    const list = items();
    const current = list.indexOf(e.target as HTMLElement);
    const focusAt = (i: number) => list[Math.max(0, Math.min(list.length - 1, i))]?.focus();

    switch (e.key) {
      case "ArrowDown":
        focusAt(current < 0 ? selectedIndex : current + 1);
        break;
      case "ArrowUp":
        focusAt(current < 0 ? selectedIndex : current - 1);
        break;
      case "Home":
        focusAt(0);
        break;
      case "End":
        focusAt(list.length - 1);
        break;
      case "Enter":
      case " ":
        if (current >= 0) choose(options[current].value);
        break;
      case "Escape":
        close();
        break;
      case "Tab":
        break; // Radix traps Tab while open.
      default:
        return;
    }
    e.preventDefault();
    e.stopPropagation(); // Don't let Escape also close the surrounding popover.
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={open}
        aria-autocomplete="none"
        aria-invalid={invalid}
        aria-describedby={describedBy}
        data-slot="select-trigger"
        data-size="default"
        data-state={open ? "open" : "closed"}
        class={ui.selectTrigger}
        onPointerDown={onTriggerPointerDown}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKeyDown}
      >
        <span data-slot="select-value" style={{ pointerEvents: "none" }}>
          {selected.label}
        </span>
        <ChevronDown class="size-4 opacity-50" aria-hidden="true" />
      </button>

      {presence.isPresent && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            position: "fixed",
            top: position?.top ?? 0,
            left: position?.left ?? 0,
            minWidth: triggerRef.current?.offsetWidth,
            maxHeight: window.innerHeight - VIEWPORT_MARGIN * 2,
            margin: 0,
            zIndex: 50,
            visibility: position || !open ? "visible" : "hidden",
          }}
        >
          <div
            ref={contentRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            data-slot="select-content"
            data-state={presence.state}
            class={ui.selectContent}
            style={{
              display: "flex",
              flexDirection: "column",
              boxSizing: "border-box",
              maxHeight: "100%",
              outline: "none",
              "--radix-select-content-available-height": `${window.innerHeight - VIEWPORT_MARGIN * 2}px`,
              "--radix-select-content-transform-origin": position?.origin ?? "50% 50%",
            }}
            onKeyDown={onContentKeyDown}
            onAnimationEnd={presence.onAnimationEnd}
          >
            <div role="presentation" class="p-1" style={{ flex: 1, overflow: "hidden auto" }}>
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <div
                    key={option.value}
                    role="option"
                    tabIndex={-1}
                    aria-selected={isSelected}
                    data-slot="select-item"
                    data-state={isSelected ? "checked" : "unchecked"}
                    class={ui.selectItem}
                    onPointerMove={(e) => (e.currentTarget as HTMLElement).focus({ preventScroll: true })}
                    onPointerLeave={() => contentRef.current?.focus({ preventScroll: true })}
                    onClick={() => choose(option.value)}
                  >
                    <span data-slot="select-item-indicator" class={ui.selectItemIndicator}>
                      {isSelected && <Check class="size-4" aria-hidden="true" />}
                    </span>
                    <span data-slot="select-item-text">{option.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
