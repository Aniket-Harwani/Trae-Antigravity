import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/whatsapp/test — validate credentials with Meta Graph API
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { phoneNumberId, accessToken } = await req.json()
  if (!phoneNumberId || !accessToken)
    return NextResponse.json({ error: 'phoneNumberId and accessToken required' }, { status: 400 })

  try {
    // Call Meta Graph API to verify credentials
    const url = `https://graph.facebook.com/v19.0/${phoneNumberId}?access_token=${accessToken}`
    const res = await fetch(url)
    const data = await res.json()

    if (data.error) {
      return NextResponse.json({
        valid: false,
        error: data.error.message ?? 'Invalid credentials',
        code: data.error.code,
      })
    }

    // Credentials are valid — mark as verified in DB
    await prisma.whatsappConfig.updateMany({
      where: { workspaceId },
      data: { verified: true },
    })

    return NextResponse.json({
      valid: true,
      phoneNumber: data.display_phone_number ?? null,
      verifiedName: data.verified_name ?? null,
      qualityRating: data.quality_rating ?? null,
    })
  } catch (err: any) {
    return NextResponse.json({ valid: false, error: 'Network error: ' + err.message }, { status: 500 })
  }
}
