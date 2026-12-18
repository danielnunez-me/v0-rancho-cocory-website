"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import type { PageContent } from "@rancho-cocory/shared"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"

type SectionId =
  | "hero"
  | "services"
  | "experiences"
  | "partners"
  | "gallery"
  | "testimonials"
  | "faq"
  | "contact"
  | "navbar"
  | "footer"
  | "seo"

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "hero", label: "Hero" },
  { id: "services", label: "Servicios" },
  { id: "experiences", label: "Nosotros" },
  { id: "partners", label: "Membresías" },
  { id: "gallery", label: "Galería" },
  { id: "testimonials", label: "Testimonios" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Contacto" },
  { id: "navbar", label: "Navbar" },
  { id: "footer", label: "Footer" },
  { id: "seo", label: "SEO / Marca" },
]

async function patchContent(path: string, value: unknown) {
  const res = await fetch("/api/cms/content", {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, value }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `Error ${res.status}`)
  }
  return res.json() as Promise<PageContent>
}

function Field({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string
  value: string | undefined | null
  onChange: (v: string) => void
  multiline?: boolean
}) {
  const safe = value ?? ""
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      {multiline ? (
        <Textarea
          value={safe}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
        />
      ) : (
        <Input value={safe} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  )
}

const EMPTY_PARTNER_CARD = {
  title: "",
  description: "",
  ctaPrimary: "",
  ctaPrimaryHref: "",
  ctaSecondary: "",
  ctaSecondaryHref: "",
  benefits: [] as Array<{
    id: string
    title: string
    description: string
    deletedAt?: string | null
  }>,
}

function buildSectionDraft(content: PageContent, section: SectionId) {
  if (section === "seo") {
    return {
      seo: { ...(content.seo ?? {}) },
      branding: { ...(content.branding ?? {}) },
      loader: { ...(content.loader ?? {}) },
      whatsapp: { ...(content.whatsapp ?? {}) },
    }
  }

  const raw = content[section]
  const cloned =
    raw && typeof raw === "object"
      ? structuredClone(raw)
      : ({} as Record<string, unknown>)

  if (section === "navbar") {
    return {
      address: "",
      addressHref: "",
      hours: "",
      phone: "",
      phoneHref: "",
      whatsappHref: "",
      reserveLabel: "",
      ...cloned,
      navLinks: Array.isArray((cloned as { navLinks?: unknown }).navLinks)
        ? (cloned as { navLinks: unknown[] }).navLinks
        : [],
    }
  }

  if (section === "partners") {
    return {
      eyebrow: "",
      title: "",
      subtitle: "",
      ...cloned,
      memberships: {
        ...EMPTY_PARTNER_CARD,
        ...((cloned as { memberships?: object }).memberships ?? {}),
      },
      tourOperators: {
        ...EMPTY_PARTNER_CARD,
        ...((cloned as { tourOperators?: object }).tourOperators ?? {}),
      },
    }
  }

  if (section === "contact") {
    return {
      eyebrow: "",
      title: "",
      subtitle: "",
      socialLabel: "",
      mapEmbedUrl: "",
      ...cloned,
      contactInfo: Array.isArray(
        (cloned as { contactInfo?: unknown }).contactInfo,
      )
        ? (cloned as { contactInfo: unknown[] }).contactInfo
        : [],
      socialLinks: Array.isArray(
        (cloned as { socialLinks?: unknown }).socialLinks,
      )
        ? (cloned as { socialLinks: unknown[] }).socialLinks
        : [],
    }
  }

  return cloned
}

export function ContentPanel() {
  const [content, setContent] = useState<PageContent | null>(null)
  const [section, setSection] = useState<SectionId>("hero")
  const [draftSection, setDraftSection] = useState<SectionId | null>(null)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<any>(null)

  const load = useCallback(async () => {
    const res = await fetch("/api/cms/content", { credentials: "include" })
    if (!res.ok) throw new Error("No se pudo cargar el contenido")
    const data = (await res.json()) as PageContent
    setContent(data)
  }, [])

  useEffect(() => {
    void load().catch((e) => toast.error(e.message))
  }, [load])

  useEffect(() => {
    if (!content) return
    setDraft(buildSectionDraft(content, section))
    setDraftSection(section)
  }, [content, section])

  function selectSection(next: SectionId) {
    if (next === section) return
    setDraft(null)
    setDraftSection(null)
    setSection(next)
  }

  async function save() {
    if (!draft) return
    setSaving(true)
    try {
      let updated: PageContent
      if (section === "seo") {
        updated = await patchContent("seo", draft.seo)
        updated = await patchContent("branding", draft.branding)
        updated = await patchContent("loader", draft.loader)
        updated = await patchContent("whatsapp", draft.whatsapp)
      } else {
        updated = await patchContent(section, draft)
      }
      setContent(updated)
      toast.success("Contenido guardado (misma fuente que el editor inline)")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error al guardar")
    } finally {
      setSaving(false)
    }
  }

  const draftReady = Boolean(content && draft && draftSection === section)

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-4 text-sm text-sky-950">
        <p className="font-semibold">Editor inline activo</p>
        <p className="mt-1 text-sky-900/80">
          Además de estos formularios, puedes editar el mismo contenido en vivo
          en el sitio público (misma base de datos /{" "}
          <code className="text-xs">pageContent</code>).
        </p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sky-900/90">
          <li>Mantén la sesión Admin/Editor abierta en este panel.</li>
          <li>
            Abre el{" "}
            <Link href="/" className="font-semibold underline" target="_blank">
              sitio principal
            </Link>{" "}
            en otra pestaña.
          </li>
          <li>
            Usa el botón flotante de edición (esquina) para textos, listas e
            imágenes.
          </li>
          <li>
            Los cambios del inline y de estos formularios se sobrescriben
            mutuamente: guarda y recarga si editas por ambos lados.
          </li>
        </ol>
      </div>

      <nav className="flex gap-2 overflow-x-auto pb-1">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectSection(item.id)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              section === item.id
                ? "bg-foreground text-background"
                : "bg-sky-50 text-foreground ring-1 ring-sky-100 hover:bg-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {!draftReady ? (
        <p className="text-sm text-muted-foreground">Cargando sección…</p>
      ) : (
      <div className="space-y-4">
        {section === "hero" && (
          <div className="grid gap-3 md:grid-cols-2">
            <Field
              label="Tagline"
              value={draft.tagline}
              onChange={(v) => setDraft({ ...draft, tagline: v })}
            />
            <Field
              label="Ubicación"
              value={draft.location}
              onChange={(v) => setDraft({ ...draft, location: v })}
            />
            <Field
              label="CTA primario"
              value={draft.ctaPrimary}
              onChange={(v) => setDraft({ ...draft, ctaPrimary: v })}
            />
            <Field
              label="CTA primario href"
              value={draft.ctaPrimaryHref}
              onChange={(v) => setDraft({ ...draft, ctaPrimaryHref: v })}
            />
            <Field
              label="CTA secundario"
              value={draft.ctaSecondary}
              onChange={(v) => setDraft({ ...draft, ctaSecondary: v })}
            />
            <Field
              label="CTA secundario href"
              value={draft.ctaSecondaryHref}
              onChange={(v) => setDraft({ ...draft, ctaSecondaryHref: v })}
            />
            <Field
              label="Imagen de fondo"
              value={draft.backgroundImage}
              onChange={(v) => setDraft({ ...draft, backgroundImage: v })}
            />
          </div>
        )}

        {section === "services" && (
          <SectionListForm
            draft={draft}
            setDraft={setDraft}
            itemFields={[
              "title",
              "priceLabel",
              "priceDetail",
              "description",
              "image",
              "whatsappMessage",
            ]}
            itemLabel="Servicio / actividad"
            multilineFields={["description", "whatsappMessage"]}
          />
        )}

        {section === "experiences" && (
          <SectionListForm
            draft={draft}
            setDraft={setDraft}
            itemFields={["title", "description", "icon"]}
            itemLabel="Experiencia"
          />
        )}

        {section === "partners" && (
          <div className="space-y-6">
            <div className="grid gap-3 md:grid-cols-2">
              <Field
                label="Eyebrow"
                value={draft.eyebrow}
                onChange={(v) => setDraft({ ...draft, eyebrow: v })}
              />
              <Field
                label="Título"
                value={draft.title}
                onChange={(v) => setDraft({ ...draft, title: v })}
              />
              <div className="md:col-span-2">
                <Field
                  label="Subtítulo"
                  value={draft.subtitle}
                  onChange={(v) => setDraft({ ...draft, subtitle: v })}
                  multiline
                />
              </div>
            </div>
            {(["memberships", "tourOperators"] as const).map((key) => {
              const card = {
                ...EMPTY_PARTNER_CARD,
                ...(draft[key] ?? {}),
                benefits: Array.isArray(draft[key]?.benefits)
                  ? draft[key].benefits
                  : [],
              }
              return (
                <div
                  key={key}
                  className="space-y-3 rounded-xl bg-sky-50/50 p-4 ring-1 ring-sky-100"
                >
                  <p className="text-sm font-bold capitalize">{key}</p>
                  {(
                    [
                      "title",
                      "description",
                      "ctaPrimary",
                      "ctaPrimaryHref",
                      "ctaSecondary",
                      "ctaSecondaryHref",
                    ] as const
                  ).map((field) => (
                    <Field
                      key={field}
                      label={field}
                      value={card[field]}
                      onChange={(v) =>
                        setDraft({
                          ...draft,
                          [key]: { ...card, [field]: v },
                        })
                      }
                      multiline={field === "description"}
                    />
                  ))}
                  <div className="space-y-2 border-t border-sky-100 pt-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                      Beneficios
                    </p>
                    {card.benefits.map((benefit: any, index: number) => {
                      const deleted = Boolean(benefit.deletedAt)
                      return (
                        <div
                          key={benefit.id || index}
                          className={`space-y-2 rounded-lg bg-white/80 p-3 ring-1 ring-sky-50 ${
                            deleted ? "opacity-60" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold">
                              Beneficio {index + 1}
                              {deleted ? " · eliminado" : ""}
                            </p>
                            {deleted ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="rounded-full"
                                onClick={() => {
                                  const benefits = [...card.benefits]
                                  benefits[index] = {
                                    ...benefit,
                                    deletedAt: null,
                                  }
                                  setDraft({
                                    ...draft,
                                    [key]: { ...card, benefits },
                                  })
                                }}
                              >
                                Restaurar
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  const benefits = [...card.benefits]
                                  benefits[index] = {
                                    ...benefit,
                                    deletedAt: new Date().toISOString(),
                                  }
                                  setDraft({
                                    ...draft,
                                    [key]: { ...card, benefits },
                                  })
                                }}
                              >
                                Eliminar
                              </Button>
                            )}
                          </div>
                          <Field
                            label="Título"
                            value={benefit.title || ""}
                            onChange={(v) => {
                              const benefits = [...card.benefits]
                              benefits[index] = { ...benefit, title: v }
                              setDraft({
                                ...draft,
                                [key]: { ...card, benefits },
                              })
                            }}
                          />
                          <Field
                            label="Descripción"
                            value={benefit.description || ""}
                            onChange={(v) => {
                              const benefits = [...card.benefits]
                              benefits[index] = { ...benefit, description: v }
                              setDraft({
                                ...draft,
                                [key]: { ...card, benefits },
                              })
                            }}
                            multiline
                          />
                        </div>
                      )
                    })}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() => {
                        const benefits = [
                          ...card.benefits,
                          {
                            id: `ben-${Date.now()}`,
                            title: "",
                            description: "",
                            deletedAt: null,
                          },
                        ]
                        setDraft({
                          ...draft,
                          [key]: { ...card, benefits },
                        })
                      }}
                    >
                      Añadir beneficio
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {section === "gallery" && (
          <div className="grid gap-3 md:grid-cols-2">
            {(
              [
                "eyebrow",
                "title",
                "subtitle",
                "handle",
                "profileBio",
                "profileImage",
                "instagramUrl",
                "followLabel",
              ] as const
            ).map((field) => (
              <Field
                key={field}
                label={field}
                value={draft[field]}
                onChange={(v) => setDraft({ ...draft, [field]: v })}
                multiline={field === "subtitle" || field === "profileBio"}
              />
            ))}
            <p className="md:col-span-2 text-xs text-muted-foreground">
              Elfsight (activar / App ID) se gestiona en <strong>Widgets</strong>.
              Archivos locales en <strong>Galería / Media</strong>.
            </p>
          </div>
        )}

        {section === "testimonials" && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              API key, Place ID, activar/desactivar y caché se gestionan en la
              pestaña <strong>Widgets</strong>. Aquí editas textos de la
              sección.
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {(
                ["eyebrow", "title", "googleReviewsUrl", "viewAllLabel"] as const
              ).map((field) => (
                <Field
                  key={field}
                  label={field}
                  value={String(draft[field] ?? "")}
                  onChange={(v) => setDraft({ ...draft, [field]: v })}
                />
              ))}
            </div>
          </div>
        )}

        {section === "faq" && (
          <SectionListForm
            draft={draft}
            setDraft={setDraft}
            itemFields={["question", "answer"]}
            itemLabel="Pregunta"
            multilineFields={["answer"]}
          />
        )}

        {section === "contact" && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              {(
                ["eyebrow", "title", "subtitle", "socialLabel", "mapEmbedUrl"] as const
              ).map((field) => (
                <Field
                  key={field}
                  label={field}
                  value={draft[field]}
                  onChange={(v) => setDraft({ ...draft, [field]: v })}
                  multiline={field === "subtitle" || field === "mapEmbedUrl"}
                />
              ))}
            </div>
            <div className="space-y-3">
              <p className="text-sm font-bold">Datos de contacto</p>
              {(Array.isArray(draft.contactInfo) ? draft.contactInfo : []).map(
                (item: any, index: number) => (
                  <div
                    key={item.id || index}
                    className="grid gap-2 rounded-lg bg-sky-50/50 p-3 md:grid-cols-3"
                  >
                    <Field
                      label="Etiqueta"
                      value={item.label}
                      onChange={(v) => {
                        const contactInfo = [
                          ...(draft.contactInfo ?? []),
                        ]
                        contactInfo[index] = { ...item, label: v }
                        setDraft({ ...draft, contactInfo })
                      }}
                    />
                    <Field
                      label="Valor"
                      value={item.value}
                      onChange={(v) => {
                        const contactInfo = [
                          ...(draft.contactInfo ?? []),
                        ]
                        contactInfo[index] = { ...item, value: v }
                        setDraft({ ...draft, contactInfo })
                      }}
                    />
                    <Field
                      label="Href"
                      value={item.href || ""}
                      onChange={(v) => {
                        const contactInfo = [
                          ...(draft.contactInfo ?? []),
                        ]
                        contactInfo[index] = { ...item, href: v }
                        setDraft({ ...draft, contactInfo })
                      }}
                    />
                  </div>
                ),
              )}
            </div>
          </div>
        )}

        {section === "navbar" && (
          <div className="space-y-6">
            <div className="grid gap-3 md:grid-cols-2">
              {(
                [
                  "address",
                  "addressHref",
                  "hours",
                  "phone",
                  "phoneHref",
                  "whatsappHref",
                  "reserveLabel",
                ] as const
              ).map((field) => (
                <Field
                  key={field}
                  label={field}
                  value={draft[field]}
                  onChange={(v) => setDraft({ ...draft, [field]: v })}
                />
              ))}
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                  Menú principal (navLinks)
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    const navLinks = [
                      ...(draft.navLinks ?? []),
                      {
                        id: `nav-${Date.now()}`,
                        label: "Nuevo enlace",
                        href: "#",
                        deletedAt: null,
                      },
                    ]
                    setDraft({ ...draft, navLinks })
                  }}
                >
                  Añadir ítem
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Orden = orden en el menú del sitio. Soft delete oculta el ítem
                del público; Restaurar lo vuelve a mostrar (misma fuente que el
                navbar inline).
              </p>
              <ul className="space-y-3">
                {(draft.navLinks ?? []).map((link: any, index: number) => {
                  const deleted = Boolean(link.deletedAt)
                  return (
                    <li
                      key={link.id || `${link.href}-${index}`}
                      className={`space-y-2 rounded-xl bg-sky-50/50 p-4 ring-1 ring-sky-100 ${
                        deleted ? "opacity-60" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold">
                          Ítem {index + 1}
                          {deleted ? " · oculto" : ""}
                        </p>
                        <div className="flex flex-wrap gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="rounded-full"
                            disabled={index === 0}
                            onClick={() => {
                              const navLinks = [...(draft.navLinks ?? [])]
                              if (index <= 0) return
                              ;[navLinks[index - 1], navLinks[index]] = [
                                navLinks[index],
                                navLinks[index - 1],
                              ]
                              setDraft({ ...draft, navLinks })
                            }}
                          >
                            ↑
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="rounded-full"
                            disabled={index >= (draft.navLinks?.length ?? 0) - 1}
                            onClick={() => {
                              const navLinks = [...(draft.navLinks ?? [])]
                              if (index >= navLinks.length - 1) return
                              ;[navLinks[index + 1], navLinks[index]] = [
                                navLinks[index],
                                navLinks[index + 1],
                              ]
                              setDraft({ ...draft, navLinks })
                            }}
                          >
                            ↓
                          </Button>
                          {deleted ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="rounded-full"
                              onClick={() => {
                                const navLinks = [...(draft.navLinks ?? [])]
                                navLinks[index] = {
                                  ...link,
                                  deletedAt: null,
                                }
                                setDraft({ ...draft, navLinks })
                              }}
                            >
                              Restaurar
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                const navLinks = [...(draft.navLinks ?? [])]
                                navLinks[index] = {
                                  ...link,
                                  deletedAt: new Date().toISOString(),
                                }
                                setDraft({ ...draft, navLinks })
                              }}
                            >
                              Ocultar
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="grid gap-2 md:grid-cols-2">
                        <Field
                          label="Etiqueta"
                          value={link.label || ""}
                          onChange={(v) => {
                            const navLinks = [...(draft.navLinks ?? [])]
                            navLinks[index] = { ...link, label: v }
                            setDraft({ ...draft, navLinks })
                          }}
                        />
                        <Field
                          label="URL / ancla"
                          value={link.href || ""}
                          onChange={(v) => {
                            const navLinks = [...(draft.navLinks ?? [])]
                            navLinks[index] = { ...link, href: v }
                            setDraft({ ...draft, navLinks })
                          }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        )}

        {section === "footer" && (
          <div className="grid gap-3 md:grid-cols-2">
            {(
              [
                "description",
                "linksTitle",
                "contactTitle",
                "addressLine1",
                "addressLine2",
                "phone",
                "phoneHref",
                "email",
                "emailHref",
                "copyright",
                "creditName",
                "creditUrl",
              ] as const
            ).map((field) => (
              <Field
                key={field}
                label={field}
                value={draft[field]}
                onChange={(v) => setDraft({ ...draft, [field]: v })}
                multiline={field === "description"}
              />
            ))}
          </div>
        )}

        {section === "seo" && (
          <div className="space-y-6">
            <div className="grid gap-3 md:grid-cols-2">
              {Object.keys(draft.seo ?? {}).map((field) => (
                <Field
                  key={field}
                  label={`seo.${field}`}
                  value={String(draft.seo?.[field] ?? "")}
                  onChange={(v) =>
                    setDraft({
                      ...draft,
                      seo: { ...(draft.seo ?? {}), [field]: v },
                    })
                  }
                  multiline={field.includes("description")}
                />
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {Object.keys(draft.branding ?? {}).map((field) => (
                <Field
                  key={field}
                  label={`branding.${field}`}
                  value={String(draft.branding?.[field] ?? "")}
                  onChange={(v) =>
                    setDraft({
                      ...draft,
                      branding: { ...(draft.branding ?? {}), [field]: v },
                    })
                  }
                />
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {Object.keys(draft.loader ?? {}).map((field) => (
                <Field
                  key={field}
                  label={`loader.${field}`}
                  value={String(draft.loader?.[field] ?? "")}
                  onChange={(v) =>
                    setDraft({
                      ...draft,
                      loader: { ...(draft.loader ?? {}), [field]: v },
                    })
                  }
                />
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      <div className="flex flex-wrap gap-3 border-t border-sky-100 pt-4">
        <Button
          className="rounded-full"
          disabled={saving || !draftReady}
          onClick={() => void save()}
        >
          {saving ? "Guardando…" : "Guardar sección"}
        </Button>
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => void load().then(() => toast.message("Recargado"))}
        >
          Recargar desde DB
        </Button>
        <Button asChild variant="secondary" className="rounded-full">
          <Link href="/" target="_blank">
            Abrir sitio (editor inline)
          </Link>
        </Button>
      </div>
    </div>
  )
}

function SectionListForm({
  draft,
  setDraft,
  itemFields,
  itemLabel,
  multilineFields = [],
}: {
  draft: any
  setDraft: (v: any) => void
  itemFields: string[]
  itemLabel: string
  multilineFields?: string[]
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field
          label="Eyebrow"
          value={draft.eyebrow}
          onChange={(v) => setDraft({ ...draft, eyebrow: v })}
        />
        <Field
          label="Título"
          value={draft.title}
          onChange={(v) => setDraft({ ...draft, title: v })}
        />
        <div className="md:col-span-2">
          <Field
            label="Subtítulo"
            value={draft.subtitle || ""}
            onChange={(v) => setDraft({ ...draft, subtitle: v })}
            multiline
          />
        </div>
      </div>

      {draft.items?.map((item: any, index: number) => (
        <div
          key={item.id || index}
          className={`space-y-2 rounded-xl bg-sky-50/50 p-4 ring-1 ring-sky-100 ${
            item.deletedAt ? "opacity-60" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">
              {itemLabel} {index + 1}
              {item.deletedAt ? " · eliminado" : ""}
            </p>
            {item.deletedAt ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  const items = [...draft.items]
                  items[index] = { ...item, deletedAt: null }
                  setDraft({ ...draft, items })
                }}
              >
                Restaurar
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  const items = [...draft.items]
                  items[index] = {
                    ...item,
                    deletedAt: new Date().toISOString(),
                  }
                  setDraft({ ...draft, items })
                }}
              >
                Eliminar
              </Button>
            )}
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            {itemFields.map((field) => (
              <Field
                key={field}
                label={
                  field === "whatsappMessage"
                    ? "Mensaje WhatsApp (wa.me)"
                    : field
                }
                value={String(item[field] ?? "")}
                onChange={(v) => {
                  const items = [...draft.items]
                  items[index] = { ...item, [field]: v }
                  setDraft({ ...draft, items })
                }}
                multiline={multilineFields.includes(field)}
              />
            ))}
          </div>
          {Array.isArray(item.includes) && (
            <Field
              label="Incluye (una por línea)"
              value={item.includes.join("\n")}
              onChange={(v) => {
                const items = [...draft.items]
                items[index] = {
                  ...item,
                  includes: v
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }
                setDraft({ ...draft, items })
              }}
              multiline
            />
          )}
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        className="rounded-full"
        onClick={() => {
          const blank: Record<string, unknown> = {
            id: `${itemLabel.toLowerCase()}-${Date.now()}`,
          }
          for (const field of itemFields) blank[field] = ""
          if (itemFields.includes("title") && draft.items?.[0]?.includes) {
            blank.includes = []
          }
          setDraft({ ...draft, items: [...(draft.items || []), blank] })
        }}
      >
        Añadir {itemLabel.toLowerCase()}
      </Button>
    </div>
  )
}
