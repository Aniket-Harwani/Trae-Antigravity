import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

function getWorkspaceId(session: any) {
  return session?.user?.workspaceId as string | undefined
}

// GET /api/products?categoryId=xxx
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const categoryId = searchParams.get('categoryId')

  const products = await prisma.product.findMany({
    where: { workspaceId, ...(categoryId ? { categoryId } : {}) },
    include: { category: { select: { name: true, emoji: true } } },
    orderBy: [{ categoryId: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
  })

  return NextResponse.json(products)
}

// POST /api/products
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { title, description, price, imageUrl, availability, categoryId } = await req.json()

  if (!title || !price || !imageUrl || !categoryId)
    return NextResponse.json({ error: 'title, price, imageUrl, categoryId required' }, { status: 400 })

  // Verify category belongs to this workspace
  const category = await prisma.category.findFirst({ where: { id: categoryId, workspaceId } })
  if (!category) return NextResponse.json({ error: 'Category not found' }, { status: 404 })

  const product = await prisma.product.create({
    data: { title, description, price: Number(price), imageUrl, availability: availability ?? 'in stock', categoryId, workspaceId },
    include: { category: { select: { name: true, emoji: true } } },
  })

  return NextResponse.json(product, { status: 201 })
}

// PATCH /api/products
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, title, description, price, imageUrl, availability, categoryId } = await req.json()
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

  const product = await prisma.product.update({
    where: { id, workspaceId },
    data: { title, description, ...(price !== undefined ? { price: Number(price) } : {}), imageUrl, availability, categoryId },
    include: { category: { select: { name: true, emoji: true } } },
  })

  return NextResponse.json(product)
}

// DELETE /api/products?id=xxx
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = getWorkspaceId(session)
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

  await prisma.product.delete({ where: { id, workspaceId } })
  return NextResponse.json({ success: true })
}
