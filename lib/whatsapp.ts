import axios from 'axios'

const WA_API_VERSION = 'v19.0'
const WA_BASE_URL = `https://graph.facebook.com/${WA_API_VERSION}`

// In-memory session to track customer state across messages
// Key: customerPhone, Value: { state, categoryId, offset }
const sessions = new Map<string, { state: string; categoryId?: string; offset?: number }>()

export const getSession = (phone: string) =>
  sessions.get(phone) ?? { state: 'IDLE' }

export const setSession = (phone: string, data: object) =>
  sessions.set(phone, { ...getSession(phone), ...data })

// ─── Core send helper ────────────────────────────────────────────────────────

const sendWA = async (phoneNumberId: string, accessToken: string, payload: object) => {
  try {
    const res = await axios.post(
      `${WA_BASE_URL}/${phoneNumberId}/messages`,
      { messaging_product: 'whatsapp', recipient_type: 'individual', ...payload },
      { headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' } }
    )
    return res.data
  } catch (err: any) {
    console.error('[WA Send Error]', err.response?.data ?? err.message)
    throw err
  }
}

// ─── Message types ────────────────────────────────────────────────────────────

export const sendText = (phoneNumberId: string, accessToken: string, to: string, text: string) =>
  sendWA(phoneNumberId, accessToken, { to, type: 'text', text: { body: text, preview_url: false } })

export const sendImage = (
  phoneNumberId: string,
  accessToken: string,
  to: string,
  imageUrl: string,
  caption: string
) =>
  sendWA(phoneNumberId, accessToken, {
    to,
    type: 'image',
    image: { link: imageUrl, caption },
  })

// Interactive list — for category selection (max 10 rows per section)
export const sendCategoryList = async (
  phoneNumberId: string,
  accessToken: string,
  to: string,
  categories: { id: string; name: string; description?: string | null; emoji: string }[],
  shopName: string,
  welcomeMessage: string
) => {
  // WhatsApp allows max 10 rows per section. Split into sections of 10.
  const chunkSize = 10
  const sections = []
  for (let i = 0; i < categories.length; i += chunkSize) {
    sections.push({
      title: i === 0 ? 'Our Collections' : 'More Categories',
      rows: categories.slice(i, i + chunkSize).map((cat) => ({
        id: `cat_${cat.id}`,
        title: `${cat.emoji} ${cat.name}`.slice(0, 24),
        description: (cat.description ?? `Browse ${cat.name}`).slice(0, 72),
      })),
    })
  }

  return sendWA(phoneNumberId, accessToken, {
    to,
    type: 'interactive',
    interactive: {
      type: 'list',
      header: { type: 'text', text: shopName },
      body: { text: welcomeMessage },
      footer: { text: 'Tap to explore 👇' },
      action: { button: '🛍️ View Categories', sections },
    },
  })
}

// Back-to-menu button
export const sendBackButton = (
  phoneNumberId: string,
  accessToken: string,
  to: string,
  categoryName: string,
  total: number,
  shown: number
) =>
  sendWA(phoneNumberId, accessToken, {
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: {
        text: `Showing *${shown} of ${total}* items in *${categoryName}* 👆\n\nWant to explore more?`,
      },
      action: {
        buttons: [
          { type: 'reply', reply: { id: 'back_to_menu', title: '🔙 Back to Menu' } },
          ...(shown < total
            ? [{ type: 'reply', reply: { id: 'see_more', title: '📦 See More' } }]
            : []),
        ],
      },
    },
  })

// ─── Send products as image messages with delay ───────────────────────────────

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))
const BATCH_SIZE = 10 // images per reply before showing "See More"

export const sendProductImages = async (
  phoneNumberId: string,
  accessToken: string,
  to: string,
  products: { title: string; price: number; currency: string; imageUrl: string; description?: string | null }[],
  categoryName: string,
  offset = 0
): Promise<{ sent: number; total: number }> => {
  const batch = products.slice(offset, offset + BATCH_SIZE)
  let sent = 0

  for (const product of batch) {
    const caption =
      `*${product.title}*\n` +
      `💰 ₹${product.price.toLocaleString('en-IN')}\n` +
      (product.description ? `📝 ${product.description.slice(0, 100)}` : '')

    await sendImage(phoneNumberId, accessToken, to, product.imageUrl, caption)
    sent++
    await delay(350) // 350ms between images to respect rate limits
  }

  await sendBackButton(
    phoneNumberId,
    accessToken,
    to,
    categoryName,
    products.length,
    offset + sent
  )

  return { sent, total: products.length }
}
