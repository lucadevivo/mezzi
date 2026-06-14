"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

export interface SelectOption {
  value: string
  label: string
}

interface Props {
  value: string
  onChange: (v: string) => void
  options: SelectOption[]
  label?: string
  /** "pill" = compatto (riepilogo), "field" = con label sopra (filtri) */
  variant?: "pill" | "field"
  className?: string
}

export function CustomSelect({
  value,
  onChange,
  options,
  label,
  variant = "field",
  className,
}: Props) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 })
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Tracker per distinguere scroll da tap nelle opzioni
  const touchStartYRef = useRef(0)
  const isScrollingRef = useRef(false)

  const selected = options.find((o) => o.value === value)

  const handleOpen = () => {
    if (open) { setOpen(false); return }
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect()
      setPos({ top: r.bottom + 6, left: r.left, width: r.width })
    }
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | TouchEvent) => {
      const t = e.target as Node
      if (!wrapRef.current?.contains(t) && !dropdownRef.current?.contains(t)) {
        setOpen(false)
      }
    }
    const dismiss = (e: Event) => {
      // Non chiudere se lo scroll è dentro il dropdown stesso
      if (dropdownRef.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    document.addEventListener("mousedown", close)
    document.addEventListener("touchstart", close, { passive: true })
    window.addEventListener("scroll", dismiss, { passive: true, capture: true })
    window.addEventListener("resize", dismiss)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("touchstart", close)
      window.removeEventListener("scroll", dismiss, { capture: true })
      window.removeEventListener("resize", dismiss)
    }
  }, [open])

  const handleSelect = (v: string) => {
    onChange(v)
    setOpen(false)
  }

  return (
    <>
      <div ref={wrapRef} className={cn("flex flex-col gap-1.5", className)}>
        {label && (
          <span className="px-1 text-xs font-medium text-muted-foreground">
            {label}
          </span>
        )}

        <button
          ref={triggerRef}
          type="button"
          onClick={handleOpen}
          aria-haspopup="listbox"
          aria-expanded={open}
          className={cn(
            "glass flex w-full items-center justify-between gap-2 font-medium text-foreground transition-all",
            variant === "pill"
              ? "rounded-full px-3.5 py-2 text-[13px]"
              : "min-h-[44px] rounded-2xl px-4 py-3 text-sm",
            open && "ring-2 ring-primary/30",
          )}
        >
          <span className="min-w-0 truncate whitespace-nowrap">
            {selected?.label ?? "—"}
          </span>
          <ChevronDown
            className={cn(
              "shrink-0 text-muted-foreground transition-transform duration-200",
              variant === "pill" ? "size-3.5" : "size-4",
              open && "rotate-180",
            )}
          />
        </button>
      </div>

      {/* Dropdown via Portal su document.body: indispensabile perché un
          antenato con backdrop-filter (.glass/.glass-strong) crea un containing
          block per i figli position:fixed — su iOS Safari la tendina finirebbe
          fuori schermo. Il portal la sposta fuori dalla card → fixed torna
          relativo al viewport e le coordinate di getBoundingClientRect sono corrette. */}
      {open && createPortal(
        <div
          ref={dropdownRef}
          role="listbox"
          className="custom-select-dropdown backdrop-blur-xl backdrop-saturate-200 fixed z-[9999] rounded-2xl py-1 animate-in fade-in-0 zoom-in-95 slide-in-from-top-1 duration-150"
          style={{
            top: pos.top,
            left: pos.left,
            width: pos.width,
            // Scroll fluido su iOS — serve inline oltre al CSS per precedenza
            WebkitOverflowScrolling: "touch" as const,
            overscrollBehavior: "contain",
            touchAction: "pan-y",
          }}
          // Tracking touch per distinguere scroll da tap sulle opzioni
          onTouchStart={(e) => {
            touchStartYRef.current = e.touches[0].clientY
            isScrollingRef.current = false
          }}
          onTouchMove={(e) => {
            if (Math.abs(e.touches[0].clientY - touchStartYRef.current) > 6) {
              isScrollingRef.current = true
            }
          }}
        >
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              // Usa onClick ma ignora se l'utente stava scrollando
              onClick={() => {
                if (!isScrollingRef.current) handleSelect(opt.value)
              }}
              className={cn(
                "flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium transition-colors",
                opt.value === value
                  ? "text-primary"
                  : "text-foreground hover:bg-primary/8",
              )}
            >
              <span>{opt.label}</span>
              {opt.value === value && <Check className="size-4 shrink-0" />}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
