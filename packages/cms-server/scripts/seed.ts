import "dotenv/config"
import { defaultPageContent } from "@rancho-cocory/shared"
import {
  ensurePageContentInitialized,
  getPrisma,
  hashPassword,
  seedPageContent,
} from "../src/index"

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required")
  }

  const prisma = getPrisma()

  const { seeded } = await ensurePageContentInitialized()
  if (!seeded) {
    // Refresh loader default to GIF if still on webm
    try {
      const current = await prisma.pageContent.findUnique({ where: { id: "main" } })
      const data = current?.data as { loader?: { videoUrl?: string } } | undefined
      if (data?.loader?.videoUrl?.endsWith(".webm")) {
        await seedPageContent({
          ...defaultPageContent,
          ...(typeof current?.data === "object" && current?.data
            ? (current.data as typeof defaultPageContent)
            : {}),
          loader: {
            ...defaultPageContent.loader,
            videoUrl: "/loader-video.gif",
          },
        })
        console.log("Updated loader URL to GIF")
      }
    } catch {
      // ignore
    }
    console.log("Page content already present")
  } else {
    console.log("Seeded pageContent/main")
  }

  const adminEmail = (
    process.env.ADMIN_EMAIL ?? "admin@ranchococory.com"
  ).toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin123"
  const adminHash = await hashPassword(adminPassword)

  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      name: "Administrador",
      role: "ADMIN",
      status: "ACTIVE",
    },
    update: {
      passwordHash: adminHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  })
  console.log(`Admin user ready: ${adminEmail}`)

  const editorEmail = process.env.EDITOR_EMAIL?.toLowerCase()
  if (editorEmail && process.env.EDITOR_PASSWORD) {
    const editorHash = await hashPassword(process.env.EDITOR_PASSWORD)
    await prisma.user.upsert({
      where: { email: editorEmail },
      create: {
        email: editorEmail,
        passwordHash: editorHash,
        name: "Editor",
        role: "EDITOR",
        status: "ACTIVE",
      },
      update: {
        passwordHash: editorHash,
        role: "EDITOR",
        status: "ACTIVE",
      },
    })
    console.log(`Editor user ready: ${editorEmail}`)
  }

  const localeExists = await prisma.localeConfig.findUnique({
    where: { id: "config" },
  })
  if (!localeExists) {
    await prisma.localeConfig.create({
      data: {
        id: "config",
        locales: [{ code: "en", label: "English" }],
      },
    })
    console.log("Seeded locale config (en)")
  }
}

main()
  .then(async () => {
    await getPrisma().$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await getPrisma().$disconnect()
    process.exit(1)
  })
