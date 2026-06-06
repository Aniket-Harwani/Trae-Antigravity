const { PrismaClient } = require('@prisma/client')
const p = new PrismaClient()
p.user.findMany().then(users => {
  if (users.length === 0) {
    console.log('NO USERS IN DATABASE YET')
  } else {
    users.forEach(u => console.log(`ID: ${u.id} | Email: ${u.email} | Name: ${u.name} | Role: ${u.role}`))
  }
}).catch(console.error).finally(() => p.$disconnect())
