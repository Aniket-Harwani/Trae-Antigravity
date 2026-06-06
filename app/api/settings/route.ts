import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/settings
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const config = await prisma.whatsappConfig.findUnique({ where: { workspaceId } })
  if (!config) return NextResponse.json(null)

  return NextResponse.json({
    id: config.id,
    phoneNumberId: config.phoneNumberId,
    verifyToken: config.verifyToken,
    businessAccountId: config.businessAccountId,
    shopName: config.shopName,
    welcomeMessage: config.welcomeMessage,
    hasAccessToken: !!config.accessToken,
    verified: config.verified,
  })
}

// POST /api/settings — test new WA credentials with Meta API FIRST, then save only if valid
// ⚠️ If the Meta API test fails, the DB is NOT touched — old working credentials are preserved.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { phoneNumberId, accessToken, verifyToken, businessAccountId } = await req.json()

  if (!phoneNumberId || !verifyToken)
    return NextResponse.json({ error: 'Phone Number ID and Verify Token are required' }, { status: 400 })

  const existing = await prisma.whatsappConfig.findUnique({ where: { workspaceId } })

  // First-time setup requires an access token
  if (!existing && !accessToken)
    return NextResponse.json({ error: 'Access token is required for first-time setup' }, { status: 400 })

  // ── STEP 1: TEST CREDENTIALS BEFORE TOUCHING THE DATABASE ───────────────────
  // Use the new token if provided, otherwise use the already-saved token
  const tokenToTest = accessToken || existing?.accessToken

  let testResult: { valid: boolean; error?: string; phoneNumber?: string; verifiedName?: string } = {
    valid: false,
    error: 'No access token available to test',
  }

  if (tokenToTest) {
    try {
      const url = `https://graph.facebook.com/v19.0/${phoneNumberId}?access_token=${tokenToTest}`
      const metaRes = await fetch(url)
      const metaData = await metaRes.json()

      if (metaData.error) {
        testResult = { valid: false, error: metaData.error.message }
      } else {
        testResult = {
          valid: true,
          phoneNumber: metaData.display_phone_number,
          verifiedName: metaData.verified_name,
        }
      }
    } catch {
      testResult = { valid: false, error: 'Network error — could not reach Meta API' }
    }
  }

  // ── STEP 2: ONLY WRITE TO DB IF CREDENTIALS PASSED THE META API TEST ────────
  // If credentials fail, return the error WITHOUT modifying the DB.
  // The old working credentials (if any) remain completely untouched.
  if (!testResult.valid) {
    return NextResponse.json({
      success: false,
      credentialTest: testResult,
      message: 'Credentials failed validation — database not modified. Previous credentials (if any) are preserved.',
    })
  }

  // Credentials are valid — safe to save
  const data: any = {
    phoneNumberId,
    verifyToken,
    businessAccountId: businessAccountId || null,
    workspaceId,
    verified: false, // Must complete OTP step to be fully verified
    // Preserve bot customization
    shopName: existing?.shopName ?? 'Our Store',
    welcomeMessage: existing?.welcomeMessage ?? 'Welcome! Please choose a category.',
  }

  if (accessToken) data.accessToken = accessToken

  if (existing) {
    await prisma.whatsappConfig.update({ where: { workspaceId }, data })
  } else {
    await prisma.whatsappConfig.create({ data })
  }

  return NextResponse.json({ success: true, credentialTest: testResult })
}

// PATCH /api/settings — save bot customization only (no credentials, no OTP needed)
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { shopName, welcomeMessage } = await req.json()

  const existing = await prisma.whatsappConfig.findUnique({ where: { workspaceId } })

  if (!existing) {
    return NextResponse.json({ error: 'Set up WhatsApp credentials first' }, { status: 400 })
  }

  await prisma.whatsappConfig.update({
    where: { workspaceId },
    data: {
      shopName: shopName || 'Our Store',
      welcomeMessage: welcomeMessage || 'Welcome! Please choose a category.',
    },
  })

  return NextResponse.json({ success: true })
}
