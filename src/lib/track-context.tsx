"use client"

import * as React from "react"

export type InterviewTrack = "cn" | "en" | "both"
export type UILanguage = "zh" | "en"

const STORAGE_TRACK = "interview-copilot.v1.interviewTrack"
const STORAGE_UI = "interview-copilot.v1.uiLanguage"

export interface TrackContextValue {
  track: InterviewTrack
  uiLang: UILanguage
  setTrack: (t: InterviewTrack) => void
  setUILang: (l: UILanguage) => void
}

function parseTrack(raw: string | null): InterviewTrack {
  if (raw === "cn" || raw === "en" || raw === "both") return raw
  return "both"
}

function parseUILang(raw: string | null): UILanguage {
  if (raw === "zh" || raw === "en") return raw
  return "zh"
}

const TrackContext = React.createContext<TrackContextValue | null>(null)

export function TrackProvider({ children }: { children: React.ReactNode }) {
  const [track, setTrackState] = React.useState<InterviewTrack>("both")
  const [uiLang, setUILangState] = React.useState<UILanguage>("zh")

  React.useEffect(() => {
    setTrackState(parseTrack(localStorage.getItem(STORAGE_TRACK)))
    setUILangState(parseUILang(localStorage.getItem(STORAGE_UI)))
  }, [])

  const setTrack = React.useCallback((t: InterviewTrack) => {
    setTrackState(t)
    localStorage.setItem(STORAGE_TRACK, t)
  }, [])

  const setUILang = React.useCallback((l: UILanguage) => {
    setUILangState(l)
    localStorage.setItem(STORAGE_UI, l)
  }, [])

  const value = React.useMemo<TrackContextValue>(
    () => ({
      track,
      uiLang,
      setTrack,
      setUILang,
    }),
    [track, uiLang, setTrack, setUILang],
  )

  return (
    <TrackContext.Provider value={value}>{children}</TrackContext.Provider>
  )
}

export function useTrack(): TrackContextValue {
  const ctx = React.useContext(TrackContext)
  if (!ctx) {
    throw new Error("useTrack must be used within a TrackProvider")
  }
  return ctx
}
