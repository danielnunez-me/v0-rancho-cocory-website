import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Admin | Rancho Cocory",
  robots: { index: false, follow: false },
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f0f9ff_0%,#ffffff_40%,#fffbeb_100%)] text-foreground">
      {children}
    </div>
  )
}
