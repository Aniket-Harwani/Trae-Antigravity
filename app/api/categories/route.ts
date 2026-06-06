import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

function getWorkspaceId(session: any) {
  return session?.user?.workspaceId as string | undefined
}

// GET /api/categories
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const categories = await prisma.category.findMany({
    where: { workspaceId },
    include: { _count: { select: { products: true } } },
    orderBy: { sortOrder: 'asc' },
  })

  return NextResponse.json(categories)
}

// POST /api/categories
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { name, description, emoji } = await req.json()
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 })

  const category = await prisma.category.create({
    data: { name, description, emoji: emoji || '👗', workspaceId },
  })

  return NextResponse.json(category, { status: 201 })
}

// PATCH /api/categories  (update)
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, name, description, emoji } = await req.json()
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

  const category = await prisma.category.update({
    where: { id, workspaceId },
    data: { name, description, emoji },
  })

  return NextResponse.json(category)
}

// DELETE /api/categories?id=xxx
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

  await prisma.category.delete({ where: { id, workspaceId } })
  return NextResponse.json({ success: true })
}
