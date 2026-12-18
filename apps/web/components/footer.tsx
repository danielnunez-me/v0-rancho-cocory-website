"use client"

import Image from "next/image"
import { filterActive } from "@rancho-cocory/shared"
import { LegalLinks } from "@/components/legal-modals"
import { EditableText, useEditorMode } from "@/components/editor/editor-mode"
import { EditableLink } from "@/components/editor/editable-link"
import { useContent } from "@/components/content-provider"

export function Footer() {
  const { content } = useContent()
  const { isEditorMode } = useEditorMode()
  const { footer, branding } = content
  const navLinks = isEditorMode
    ? footer.navLinks
    : filterActive(footer.navLinks)

  return (
    <footer className="bg-foreground text-background py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Mobile: logo full-width, then ENLACES | CONTACTO side-by-side.
            Desktop: classic 3-column row. */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-8 mb-6">
          <div className="col-span-2 md:col-span-1">
            <div className="mb-3">
              <Image
                src={branding.logoUrl}
                alt="Rancho Cocory"
                width={240}
                height={120}
                className="h-20 w-auto object-contain md:h-24"
              />
            </div>
            <p className="text-background/60 text-xs leading-relaxed md:text-sm max-w-prose">
              <EditableText path="footer.description" value={footer.description} multiline />
            </p>
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-[11px] uppercase tracking-wider mb-2 text-background/80 md:mb-3 md:text-sm">
              <EditableText path="footer.linksTitle" value={footer.linksTitle} />
            </h3>
            <nav className="flex flex-col gap-1.5 md:gap-2">
              {navLinks.map((link) => {
                const index = footer.navLinks.findIndex(
                  (row) =>
                    (row.id && row.id === link.id) ||
                    (row.href === link.href && row.label === link.label),
                )
                return (
                  <EditableLink
                    key={link.id || `${link.href}-${index}`}
                    hrefPath={`footer.navLinks.${index}.href`}
                    textPath={`footer.navLinks.${index}.label`}
                    href={link.href}
                    value={link.label}
                    className={`text-xs leading-snug text-background/60 hover:text-background transition-colors md:text-sm ${
                      link.deletedAt ? "opacity-50 line-through" : ""
                    }`}
                  />
                )
              })}
            </nav>
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-[11px] uppercase tracking-wider mb-2 text-background/80 md:mb-3 md:text-sm">
              <EditableText path="footer.contactTitle" value={footer.contactTitle} />
            </h3>
            <div className="flex flex-col gap-1.5 text-xs leading-snug text-background/60 md:gap-2 md:text-sm">
              <p className="break-words hyphens-auto">
                <EditableText path="footer.addressLine1" value={footer.addressLine1} />
              </p>
              <p className="break-words hyphens-auto">
                <EditableText path="footer.addressLine2" value={footer.addressLine2} />
              </p>
              <EditableLink
                hrefPath="footer.phoneHref"
                textPath="footer.phone"
                href={footer.phoneHref}
                value={footer.phone}
                className="break-all hover:text-background transition-colors"
              />
              <EditableLink
                hrefPath="footer.emailHref"
                textPath="footer.email"
                href={footer.emailHref}
                value={footer.email}
                className="break-all hover:text-background transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-background/10 pt-4 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-xs text-background/40">
            <EditableText path="footer.copyright" value={footer.copyright} />{" "}
            <EditableLink
              hrefPath="footer.creditUrl"
              textPath="footer.creditName"
              href={footer.creditUrl}
              value={footer.creditName}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline font-medium"
            />
            .
          </p>
          <div className="flex gap-4">
            <LegalLinks />
          </div>
        </div>
      </div>
    </footer>
  )
}
