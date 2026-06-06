const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const p = new PrismaClient()

async function main() {
  const email = process.argv[2]
  const newPassword = process.argv[3]
  if (!email || !newPassword) {
    console.error('Usage: node scripts/reset-password.js <email> <new-password>')
    process.exit(1)
  }
  const hashed = await bcrypt.hash(newPassword, 12)
  await p.user.update({ where: { email }, data: { password: hashed } })
  console.log(`✅ Password for ${email} has been reset successfully. You can now login.`)
}

main().catch(console.error).finally(() => p.$disconnect())
