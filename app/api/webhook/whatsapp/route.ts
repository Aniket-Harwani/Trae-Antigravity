import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import {
  sendCategoryList,
  sendProductImages,
  sendText,
  getSession,
  setSession,
} from '@/lib/whatsapp'

// ── GET: Meta webhook verification ─────────────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  if (mode !== 'subscribe' || !token || !challenge) {
    return new NextResponse('Bad Request', { status: 400 })
  }

  // Find workspace whose verifyToken matches
  const config = await prisma.whatsappConfig.findFirst({ where: { verifyToken: token } })
  if (!config) return new NextResponse('Forbidden', { status: 403 })

  return new NextResponse(challenge, { status: 200 })
}

// ── POST: Receive WhatsApp messages ────────────────────────────────────────
export async function POST(req: NextRequest) {
  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ status: 'ok' })
  }

  if (body.object !== 'whatsapp_business_account') {
    return NextResponse.json({ status: 'ok' })
  }

  // Process each entry
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value
      const message = value?.messages?.[0]
      const metadata = value?.metadata

      if (!message || !metadata) continue

      const from: string = message.from
      const phoneNumberId: string = metadata.phone_number_id

      // Load workspace config for this phone number
      const config = await prisma.whatsappConfig.findFirst({
        where: { phoneNumberId },
        include: { workspace: true },
      })

      if (!config) continue

      const { accessToken, workspaceId, shopName, welcomeMessage } = config
      const session = getSession(from)

      // ── Handle button reply (back / see more) ────────────────────────────
      if (message.type === 'interactive' && message.interactive?.type === 'button_reply') {
        const btnId: string = message.interactive.button_reply.id

        if (btnId === 'back_to_menu') {
          setSession(from, { state: 'IDLE', categoryId: undefined, offset: 0 })
          await sendCategoryMenu(phoneNumberId, accessToken, from, workspaceId, shopName, welcomeMessage)
        } else if (btnId === 'see_more' && session.categoryId) {
          const newOffset = (session.offset ?? 0) + 10
          setSession(from, { offset: newOffset })
          await sendCategoryProducts(phoneNumberId, accessToken, from, session.categoryId, newOffset)
        }
        continue
      }

      // ── Handle list reply (category selected) ────────────────────────────
      if (message.type === 'interactive' && message.interactive?.type === 'list_reply') {
        const listId: string = message.interactive.list_reply.id
        const categoryId = listId.replace('cat_', '')

        setSession(from, { state: 'VIEWING', categoryId, offset: 0 })
        await sendCategoryProducts(phoneNumberId, accessToken, from, categoryId, 0)

        // Track conversation in DB
        await prisma.conversation.upsert({
          where: { customerPhone_workspaceId: { customerPhone: from, workspaceId } },
          create: { customerPhone: from, workspaceId, lastMessage: `Viewed category`, messageCount: 1 },
          update: { messageCount: { increment: 1 }, lastMessage: `Viewed category`, updatedAt: new Date() },
        })
        continue
      }

      // ── Handle text messages ─────────────────────────────────────────────
      if (message.type === 'text') {
        const text = (message.text?.body ?? '').toLowerCase().trim()

        // Always show menu for greeting keywords or if idle
        if (['hi', 'hello', 'hey', 'menu', 'start', 'help', 'namaste', 'hii'].includes(text) || session.state === 'IDLE') {
          setSession(from, { state: 'IDLE', categoryId: undefined, offset: 0 })
          await sendCategoryMenu(phoneNumberId, accessToken, from, workspaceId, shopName, welcomeMessage)
        } else {
          // Unknown message — prompt them to use the menu
          await sendText(
            phoneNumberId,
            accessToken,
            from,
            `👋 Please use the menu below to browse our collection.\n\nType *hi* or *menu* to get started!`
          )
        }

        // Track conversation
        await prisma.conversation.upsert({
          where: { customerPhone_workspaceId: { customerPhone: from, workspaceId } },
          create: { customerPhone: from, workspaceId, lastMessage: message.text?.body, messageCount: 1 },
          update: { messageCount: { increment: 1 }, lastMessage: message.text?.body, updatedAt: new Date() },
        })
      }
    }
  }

  return NextResponse.json({ status: 'ok' })
}

// ── Helpers ─────────────────────────────────────────────────────────────────

async function sendCategoryMenu(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  workspaceId: string,
  shopName: string,
  welcomeMessage: string
) {
  const categories = await prisma.category.findMany({
    where: { workspaceId },
    orderBy: { sortOrder: 'asc' },
    select: { id: true, name: true, description: true, emoji: true },
  })

  if (categories.length === 0) {
    await sendText(phoneNumberId, accessToken, to, '🛍️ Our catalog is being updated. Please check back soon!')
    return
  }

  await sendCategoryList(phoneNumberId, accessToken, to, categories, shopName, welcomeMessage)
}

async function sendCategoryProducts(
  phoneNumberId: string,
  accessToken: string,
  to: string,
  categoryId: string,
  offset: number
) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    include: {
      products: {
        where: { availability: 'in stock' },
        orderBy: { sortOrder: 'asc' },
      },
    },
  })

  if (!category) {
    await sendText(phoneNumberId, accessToken, to, '❌ Category not found. Type *menu* to go back.')
    return
  }

  if (category.products.length === 0) {
    await sendText(
      phoneNumberId,
      accessToken,
      to,
      `😔 No products available in *${category.name}* right now.\n\nType *menu* to explore other categories.`
    )
    return
  }

  await sendProductImages(
    phoneNumberId,
    accessToken,
    to,
    category.products.map((p) => ({
      title: p.title,
      price: p.price,
      currency: p.currency,
      imageUrl: p.imageUrl,
      description: p.description,
    })),
    `${category.emoji} ${category.name}`,
    offset
  )
}
