"use client"

import Link from "next/link"
import { IdCard, Bus } from "lucide-react"
import { EditableText } from "@/components/editor/editor-mode"
import { EditableSection } from "@/components/editor/editable-section"
import { useContent } from "@/components/content-provider"
import { filterActive, type PartnersBenefit } from "@rancho-cocory/shared"

function BenefitsGrid({
  benefits,
  pathPrefix,
}: {
  benefits: PartnersBenefit[]
  pathPrefix: string
}) {
  const visible = benefits
    .map((benefit, index) => ({ benefit, index }))
    .filter(({ benefit }) => filterActive([benefit]).length > 0)

  if (visible.length === 0) return null

  return (
    <ul className="mb-8 grid gap-3 sm:grid-cols-2">
      {visible.map(({ benefit, index }) => (
        <li
          key={benefit.id}
          className="rounded-xl bg-white/60 px-4 py-3 ring-1 ring-foreground/5"
        >
          <p className="text-sm font-bold text-foreground">
            <EditableText
              path={`${pathPrefix}.benefits.${index}.title`}
              value={benefit.title}
            />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            <EditableText
              path={`${pathPrefix}.benefits.${index}.description`}
              value={benefit.description}
              multiline
            />
          </p>
        </li>
      ))}
    </ul>
  )
}

export function Partners() {
  const { content } = useContent()
  const { partners } = content

  return (
    <EditableSection
      sectionId="aliados"
      stylePath="partners.style"
      style={partners.style}
      className="relative py-12 md:py-16"
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto mb-8 max-w-2xl text-center md:mb-10">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-primary">
            <EditableText path="partners.eyebrow" value={partners.eyebrow} />
          </p>
          <h2 className="font-[family-name:var(--font-playfair)] text-3xl font-bold text-foreground md:text-4xl">
            <EditableText path="partners.title" value={partners.title} />
          </h2>
          <p className="mt-3 text-muted-foreground">
            <EditableText path="partners.subtitle" value={partners.subtitle} />
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <article className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-50 via-white to-amber-50 p-8 md:p-10">
            <div className="mb-5 inline-flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IdCard className="size-6" aria-hidden />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-foreground">
              <EditableText
                path="partners.memberships.title"
                value={partners.memberships.title}
              />
            </h3>
            <p className="mb-6 text-muted-foreground">
              <EditableText
                path="partners.memberships.description"
                value={partners.memberships.description}
              />
            </p>
            <BenefitsGrid
              benefits={partners.memberships.benefits ?? []}
              pathPrefix="partners.memberships"
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={partners.memberships.ctaPrimaryHref}
                className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
              >
                <EditableText
                  path="partners.memberships.ctaPrimary"
                  value={partners.memberships.ctaPrimary}
                />
              </Link>
              <Link
                href={partners.memberships.ctaSecondaryHref}
                className="inline-flex items-center justify-center rounded-full border border-foreground/15 bg-white/70 px-6 py-3 text-sm font-bold text-foreground transition hover:bg-white"
              >
                <EditableText
                  path="partners.memberships.ctaSecondary"
                  value={partners.memberships.ctaSecondary}
                />
              </Link>
            </div>
          </article>

          <article className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50 via-white to-sky-50 p-8 md:p-10">
            <div className="mb-5 inline-flex size-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-700">
              <Bus className="size-6" aria-hidden />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-foreground">
              <EditableText
                path="partners.tourOperators.title"
                value={partners.tourOperators.title}
              />
            </h3>
            <p className="mb-6 text-muted-foreground">
              <EditableText
                path="partners.tourOperators.description"
                value={partners.tourOperators.description}
              />
            </p>
            <BenefitsGrid
              benefits={partners.tourOperators.benefits ?? []}
              pathPrefix="partners.tourOperators"
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href={partners.tourOperators.ctaPrimaryHref}
                className="inline-flex items-center justify-center rounded-full bg-foreground px-6 py-3 text-sm font-bold text-background transition hover:bg-foreground/90"
              >
                <EditableText
                  path="partners.tourOperators.ctaPrimary"
                  value={partners.tourOperators.ctaPrimary}
                />
              </Link>
              <Link
                href={partners.tourOperators.ctaSecondaryHref}
                className="inline-flex items-center justify-center rounded-full border border-foreground/15 bg-white/70 px-6 py-3 text-sm font-bold text-foreground transition hover:bg-white"
              >
                <EditableText
                  path="partners.tourOperators.ctaSecondary"
                  value={partners.tourOperators.ctaSecondary}
                />
              </Link>
            </div>
          </article>
        </div>
      </div>
    </EditableSection>
  )
}
