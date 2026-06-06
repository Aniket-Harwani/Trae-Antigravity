import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

async function requireAdmin(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any)?.role !== 'ADMIN') return null
  return session
}

// GET /api/admin/users — list all users
export async function GET(req: NextRequest) {
  const session = await requireAdmin(req)
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? ''

  const users = await prisma.user.findMany({
    where: search ? {
      OR: [
        { email: { contains: search } },
        { name: { contains: search } },
      ]
    } : {},
    orderBy: { createdAt: 'desc' },
    include: {
      workspace: {
        include: {
          _count: { select: { products: true, categories: true, conversations: true } },
          whatsappConfig: { select: { shopName: true, phoneNumberId: true } },
        },
      },
    },
  })

  return NextResponse.json(users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
    workspace: u.workspace ? {
      id: u.workspace.id,
      name: u.workspace.name,
      products: u.workspace._count.products,
      categories: u.workspace._count.categories,
      conversations: u.workspace._count.conversations,
      shopName: u.workspace.whatsappConfig?.shopName ?? '—',
      hasWhatsappConfig: !!u.workspace.whatsappConfig,
    } : null,
  })))
}

// PATCH /api/admin/users — change role or delete user
export async function PATCH(req: NextRequest) {
  const session = await requireAdmin(req)
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id, role } = await req.json()
  if (!id || !role) return NextResponse.json({ error: 'id and role required' }, { status: 400 })
  if (!['USER', 'ADMIN'].includes(role)) return NextResponse.json({ error: 'Invalid role' }, { status: 400 })

  // Prevent self-demotion
  if ((session.user as any).id === id && role !== 'ADMIN')
    return NextResponse.json({ error: 'Cannot change your own role' }, { status: 400 })

  const user = await prisma.user.update({ where: { id }, data: { role } })
  return NextResponse.json({ success: true, role: user.role })
}

// DELETE /api/admin/users?id=xxx — delete a user and all their data
export async function DELETE(req: NextRequest) {
  const session = await requireAdmin(req)
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  if ((session.user as any).id === id)
    return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })

  await prisma.user.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
