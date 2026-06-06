import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

async function requireAdmin(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return null
  if ((session.user as any)?.role !== 'ADMIN') return null
  return session
}

// GET /api/admin/stats — global platform stats
export async function GET(req: NextRequest) {
  const session = await requireAdmin(req)
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const [totalUsers, totalWorkspaces, totalProducts, totalCategories, totalConversations, recentUsers] =
    await Promise.all([
      prisma.user.count(),
      prisma.workspace.count(),
      prisma.product.count(),
      prisma.category.count(),
      prisma.conversation.count(),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          workspace: {
            include: {
              _count: { select: { products: true, categories: true, conversations: true } },
              whatsappConfig: { select: { phoneNumberId: true, shopName: true } },
            },
          },
        },
      }),
    ])

  return NextResponse.json({
    totalUsers,
    totalWorkspaces,
    totalProducts,
    totalCategories,
    totalConversations,
    recentUsers: recentUsers.map(u => ({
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
        shopName: u.workspace.whatsappConfig?.shopName ?? null,
        phoneNumberId: u.workspace.whatsappConfig?.phoneNumberId ?? null,
        hasWhatsappConfig: !!u.workspace.whatsappConfig,
      } : null,
    })),
  })
}
