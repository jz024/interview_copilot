"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { LucideIcon } from "lucide-react"
import {
  BookOpen,
  Database,
  ClipboardList,
  LayoutDashboard,
  MessageSquare,
  Mic,
} from "lucide-react"

import { cn } from "@/lib/utils"

type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  /** Use prefix match for routes like /practice/* */
  match?: "prefix" | "exact"
}

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/questions", label: "Questions", icon: BookOpen },
  { href: "/knowledge", label: "Knowledge", icon: Database },
  {
    href: "/practice/b0000001-0000-4000-8000-000000000001",
    label: "Practice",
    icon: ClipboardList,
    match: "prefix",
  },
  { href: "/mock", label: "Mock Interview", icon: Mic },
  { href: "/review", label: "Review", icon: MessageSquare },
]

function isActive(pathname: string, item: NavItem): boolean {
  if (item.match === "prefix") {
    const base = item.href.split("/").slice(0, 2).join("/")
    return pathname === item.href || pathname.startsWith(`${base}/`)
  }
  return pathname === item.href
}

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex w-56 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="border-b border-sidebar-border px-4 py-5">
        <Link href="/dashboard" className="font-heading text-sm font-semibold">
          Interview Copilot
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">
          Interview prep for AI / SDE / MLE
        </p>
      </div>
      <nav className="flex flex-1 flex-col gap-0.5 p-2" aria-label="Main">
        {navItems.map((item) => {
          const active = isActive(pathname, item)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4 shrink-0 opacity-80" aria-hidden />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <p className="text-xs font-medium text-sidebar-foreground">Mock user</p>
        <p className="truncate text-xs text-muted-foreground" title="demo@example.com">
          demo@example.com
        </p>
      </div>
    </aside>
  )
}
