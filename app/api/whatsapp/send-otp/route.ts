import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/whatsapp/send-otp — send a 6-digit OTP to a phone via WhatsApp to prove API works
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { testPhone } = await req.json()
  if (!testPhone) return NextResponse.json({ error: 'testPhone required' }, { status: 400 })

  const config = await prisma.whatsappConfig.findUnique({ where: { workspaceId } })
  if (!config) return NextResponse.json({ error: 'WhatsApp not configured yet' }, { status: 400 })

  const otp = Math.floor(100000 + Math.random() * 900000).toString()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

  // Store OTP in DB
  await prisma.whatsappConfig.update({
    where: { workspaceId },
    data: { otpCode: otp, otpExpiresAt: expiresAt },
  })

  // Send OTP via WhatsApp
  const url = `https://graph.facebook.com/v19.0/${config.phoneNumberId}/messages`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${config.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: testPhone.replace(/\D/g, ''), // strip non-digits
      type: 'text',
      text: { body: `Your WA Catalog verification code is: *${otp}*\n\nThis code expires in 10 minutes.` },
    }),
  })
  const data = await res.json()

  if (data.error) return NextResponse.json({ error: data.error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}

// PUT /api/whatsapp/send-otp — verify the OTP entered by user
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { otp } = await req.json()
  if (!otp) return NextResponse.json({ error: 'OTP required' }, { status: 400 })

  const config = await prisma.whatsappConfig.findUnique({ where: { workspaceId } })
  if (!config?.otpCode) return NextResponse.json({ error: 'No OTP sent yet' }, { status: 400 })
  if (!config.otpExpiresAt || new Date() > config.otpExpiresAt)
    return NextResponse.json({ error: 'OTP has expired. Please send a new one.' }, { status: 400 })
  if (config.otpCode !== otp.trim())
    return NextResponse.json({ error: 'Incorrect OTP. Try again.' }, { status: 400 })

  // OTP correct — mark verified, clear OTP
  await prisma.whatsappConfig.update({
    where: { workspaceId },
    data: { verified: true, otpCode: null, otpExpiresAt: null },
  })

  return NextResponse.json({ success: true, message: 'WhatsApp number verified! Bot is now active.' })
}
