import type { Metadata } from "next"

import { Sidebar } from "@/components/sidebar"
import { TrackProvider } from "@/lib/track-context"

export const metadata: Metadata = {
  title: {
    default: "Interview Copilot",
    template: "%s · Interview Copilot",
  },
  description: "Bilingual interview prep for AI, SDE, and MLE roles.",
}

export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <TrackProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar />
        <div className="flex min-h-screen flex-1 flex-col">
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </TrackProvider>
  )
}
