"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import type { PageContent } from "@rancho-cocory/shared"
import { defaultPageContent, getUiStrings } from "@rancho-cocory/shared"
import { getPageContent, updatePageContent } from "@/lib/cms-client"
import { toast } from "sonner"

interface ContentContextValue {
  content: PageContent
  locale: string
  isLoading: boolean
  updateField: (path: string, value: unknown) => Promise<void>
  refreshContent: () => Promise<void>
}

const ContentContext = createContext<ContentContextValue>({
  content: defaultPageContent,
  locale: "es",
  isLoading: true,
  updateField: async () => {},
  refreshContent: async () => {},
})

export function useContent() {
  return useContext(ContentContext)
}

export function ContentProvider({
  children,
  locale,
  initialContent,
}: {
  children: ReactNode
  locale: string
  initialContent?: PageContent
}) {
  const [content, setContent] = useState<PageContent>(
    initialContent ?? defaultPageContent,
  )
  const [isLoading, setIsLoading] = useState(!initialContent)
  const ui = useMemo(() => getUiStrings(locale), [locale])

  const refreshContent = useCallback(async () => {
    try {
      const data = await getPageContent(locale)
      setContent(data)
    } catch {
      toast.error(ui.toastLoadError)
    } finally {
      setIsLoading(false)
    }
  }, [locale, ui.toastLoadError])

  useEffect(() => {
    void refreshContent()
  }, [refreshContent])

  // Pick up admin soft-delete/restore (and other CMS edits) when returning to the tab.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") {
        void refreshContent()
      }
    }
    function onFocus() {
      void refreshContent()
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("focus", onFocus)
    return () => {
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("focus", onFocus)
    }
  }, [refreshContent])

  const updateField = useCallback(
    async (path: string, value: unknown) => {
      try {
        const updated = await updatePageContent(path, value)
        setContent(updated)
        toast.success(ui.toastSaveSuccess)
      } catch {
        toast.error(ui.toastSaveError)
        throw new Error("Save failed")
      }
    },
    [ui.toastSaveError, ui.toastSaveSuccess],
  )

  const themeStyles = useMemo(
    () =>
      ({
        "--primary": content.theme.primary,
        "--accent": content.theme.accent,
        "--foreground": content.theme.foreground,
        "--background": content.theme.background,
      }) as React.CSSProperties,
    [content.theme],
  )

  return (
    <ContentContext.Provider
      value={{ content, locale, isLoading, updateField, refreshContent }}
    >
      <div style={themeStyles}>{children}</div>
    </ContentContext.Provider>
  )
}
