"use client"

import { useState } from "react"
import {
  filterActive,
  isActiveRecord,
  restoreAt,
  softDeleteAt,
  type Experience,
} from "@rancho-cocory/shared"
import {
  AddItemButton,
  EditableText,
  ItemControls,
  ItemEditDialog,
  useEditorMode,
} from "@/components/editor/editor-mode"
import { EditableSection } from "@/components/editor/editable-section"
import { useContent } from "@/components/content-provider"
import { getExperienceIcon } from "@/lib/icon-map"

function ExperienceCard({
  item,
  index,
  onDelete,
  onRestore,
}: {
  item: Experience
  index: number
  onDelete: () => void
  onRestore: () => void
}) {
  const { updateField } = useContent()
  const [editOpen, setEditOpen] = useState(false)
  const Icon = getExperienceIcon(item.icon)
  const basePath = `experiences.items.${index}`
  const deleted = !isActiveRecord(item)

  async function handleSave(values: Record<string, string>) {
    await updateField(basePath, {
      ...item,
      icon: values.icon,
      title: values.title,
      description: values.description,
    })
    setEditOpen(false)
  }

  return (
    <>
      <div
        className={`group relative flex flex-col items-center rounded-2xl border border-border/50 bg-background p-8 text-center transition-all duration-300 hover:border-primary/30 hover:shadow-lg ${
          deleted ? "ring-2 ring-amber-300/70" : ""
        }`}
      >
        <ItemControls
          itemLabel={item.title}
          onEdit={() => setEditOpen(true)}
          onDelete={onDelete}
          onRestore={onRestore}
          isDeleted={deleted}
        />
        <div
          className={`flex w-full flex-col items-center text-center ${
            deleted ? "opacity-55" : ""
          }`}
        >
          <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-primary/10 transition-colors group-hover:bg-primary/20">
            <Icon className="size-7 text-primary" />
          </div>
          <h3 className="mb-2 text-lg font-bold text-foreground">{item.title}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        </div>
      </div>

      <ItemEditDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Editar experiencia"
        fields={[
          {
            key: "icon",
            label: "Icono (Waves, TreePalm, Gamepad2, Trophy, Music, UtensilsCrossed)",
            value: item.icon,
          },
          { key: "title", label: "Título", value: item.title },
          {
            key: "description",
            label: "Descripción",
            value: item.description,
            multiline: true,
          },
        ]}
        onSave={handleSave}
      />
    </>
  )
}

export function Experiences() {
  const { content, updateField } = useContent()
  const { isEditorMode } = useEditorMode()
  const { experiences } = content
  const [adding, setAdding] = useState(false)
  const visibleItems = isEditorMode
    ? experiences.items
    : filterActive(experiences.items)

  async function handleAdd(values: Record<string, string>) {
    const newItem: Experience = {
      id: `exp-${Date.now()}`,
      icon: values.icon || "Waves",
      title: values.title || "Nueva experiencia",
      description: values.description || "",
      deletedAt: null,
    }
    await updateField("experiences.items", [...experiences.items, newItem])
    setAdding(false)
  }

  async function handleDelete(index: number) {
    await updateField(
      "experiences.items",
      softDeleteAt(experiences.items, index),
    )
  }

  async function handleRestore(index: number) {
    await updateField("experiences.items", restoreAt(experiences.items, index))
  }

  return (
    <EditableSection
      sectionId="experiencias"
      stylePath="experiences.style"
      style={experiences.style}
      className="px-4 py-12 md:py-16"
    >
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 text-center md:mb-10">
          <p className="text-sm font-bold uppercase tracking-widest text-primary mb-2">
            <EditableText path="experiences.eyebrow" value={experiences.eyebrow} />
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground font-serif text-balance">
            <EditableText path="experiences.title" value={experiences.title} />
          </h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto leading-relaxed">
            <EditableText
              path="experiences.subtitle"
              value={experiences.subtitle}
              multiline
            />
          </p>
          <AddItemButton
            label="Añadir Nueva Experiencia"
            onAdd={() => setAdding(true)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item) => {
            const index = experiences.items.findIndex((row) => row.id === item.id)
            return (
              <ExperienceCard
                key={item.id}
                item={item}
                index={index}
                onDelete={() => void handleDelete(index)}
                onRestore={() => void handleRestore(index)}
              />
            )
          })}
        </div>
      </div>

      <ItemEditDialog
        open={adding}
        onOpenChange={setAdding}
        title="Nueva experiencia"
        fields={[
          { key: "icon", label: "Icono", value: "Waves" },
          { key: "title", label: "Título", value: "" },
          { key: "description", label: "Descripción", value: "", multiline: true },
        ]}
        onSave={handleAdd}
      />
    </EditableSection>
  )
}
