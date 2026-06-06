/**
 * Run this script to make yourself an Admin:
 *   node scripts/make-admin.js your@email.com
 */
const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const email = process.argv[2]
  if (!email) {
    console.error('Usage: node scripts/make-admin.js <email>')
    process.exit(1)
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    console.error(`No user found with email: ${email}`)
    process.exit(1)
  }

  await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } })
  console.log(`✅ ${email} is now an ADMIN. Re-login to get the updated role in your session.`)
}

main().catch(console.error).finally(() => prisma.$disconnect())
