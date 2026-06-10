"use client"

import { useTheme } from "next-themes"
import { useEffect, useState } from "react"
import { Monitor, Moon, Sun } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [montato, setMontato] = useState(false)

  useEffect(() => setMontato(true), [])

  const opzioni = [
    { id: "light", label: "Chiaro", icon: Sun },
    { id: "dark", label: "Scuro", icon: Moon },
    { id: "system", label: "Sistema", icon: Monitor },
  ] as const

  return (
    <DropdownMenu>
      {/* Trigger stilato direttamente — evita button annidato in button (@base-ui non supporta asChild) */}
      <DropdownMenuTrigger
        className="relative inline-flex size-10 items-center justify-center rounded-2xl text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none"
        aria-label="Cambia tema"
      >
        <Sun className="size-5 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
        <Moon className="absolute size-5 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="backdrop-blur-xl backdrop-saturate-200">
        {opzioni.map((o) => (
          <DropdownMenuItem
            key={o.id}
            onClick={() => setTheme(o.id)}
            className="gap-2"
          >
            <o.icon className="size-4" />
            <span className="flex-1">{o.label}</span>
            {montato && theme === o.id && (
              <span className="size-1.5 rounded-full bg-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
