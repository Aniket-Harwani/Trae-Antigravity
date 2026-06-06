import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const workspaceId = (session?.user as any)?.workspaceId
  if (!workspaceId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [totalProducts, totalCategories, totalConversations, recentConversations] =
    await Promise.all([
      prisma.product.count({ where: { workspaceId } }),
      prisma.category.count({ where: { workspaceId } }),
      prisma.conversation.count({ where: { workspaceId } }),
      prisma.conversation.findMany({
        where: { workspaceId },
        orderBy: { updatedAt: 'desc' },
        take: 5,
      }),
    ])

  return NextResponse.json({ totalProducts, totalCategories, totalConversations, recentConversations })
}
