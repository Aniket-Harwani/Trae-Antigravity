import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  const { email } = await req.json()
  if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })

  const user = await prisma.user.findUnique({ where: { email } })
  // Always return success to prevent email enumeration attacks
  if (!user) return NextResponse.json({ success: true, mode: 'sent' })

  // Invalidate old tokens
  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, used: false },
    data: { used: true },
  })

  // Generate a cryptographically secure token
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

  await prisma.passwordResetToken.create({
    data: { token, userId: user.id, expiresAt },
  })

  // Try sending email if SMTP is configured
  const smtpHost = process.env.SMTP_HOST
  if (smtpHost) {
    try {
      const nodemailer = await import('nodemailer')
      const transporter = nodemailer.default.createTransport({
        host: smtpHost,
        port: parseInt(process.env.SMTP_PORT ?? '587'),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
      const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${token}`
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: email,
        subject: 'Reset your WA Catalog password',
        html: `<p>Click the link below to reset your password (expires in 1 hour):</p>
               <p><a href="${resetUrl}">${resetUrl}</a></p>
               <p>If you didn't request this, ignore this email.</p>`,
      })
      return NextResponse.json({ success: true, mode: 'email' })
    } catch (err) {
      console.error('[SMTP Error]', err)
    }
  }

  // Dev fallback: return the token directly (show reset link on screen)
  return NextResponse.json({ success: true, mode: 'dev', token })
}
