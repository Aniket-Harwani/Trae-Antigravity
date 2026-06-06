import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import path from 'path'
import fs from 'fs/promises'

const R2_CONFIGURED =
  process.env.R2_ACCOUNT_ID &&
  process.env.R2_ACCOUNT_ID !== 'your-cloudflare-account-id' &&
  process.env.R2_ACCESS_KEY_ID &&
  process.env.R2_ACCESS_KEY_ID !== 'your-r2-access-key'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type))
      return NextResponse.json({ error: 'Only JPEG, PNG, WebP, GIF allowed' }, { status: 400 })

    if (file.size > 5 * 1024 * 1024)
      return NextResponse.json({ error: 'File must be under 5MB' }, { status: 400 })

    const ext = file.type.split('/')[1] === 'jpeg' ? 'jpg' : file.type.split('/')[1]
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    if (R2_CONFIGURED) {
      // Production: Upload to Cloudflare R2
      const { uploadToR2 } = await import('@/lib/r2')
      const key = `products/${workspaceId}/${fileName}`
      const url = await uploadToR2(buffer, key, file.type)
      return NextResponse.json({ url, key })
    } else {
      // Development fallback: Save to public/uploads/ folder
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', workspaceId)
      await fs.mkdir(uploadDir, { recursive: true })
      await fs.writeFile(path.join(uploadDir, fileName), buffer)

      const url = `/uploads/${workspaceId}/${fileName}`
      return NextResponse.json({ url, key: url, mode: 'local' })
    }
  } catch (err: any) {
    console.error('[Upload Error]', err)
    return NextResponse.json({ error: 'Upload failed: ' + err.message }, { status: 500 })
  }
}
