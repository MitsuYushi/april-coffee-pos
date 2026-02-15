import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create default menu items
  const menuItems = [
    { name: 'Coffee', category: 'Drink', price: 3.50 },
    { name: 'Matcha', category: 'Drink', price: 4.50 },
    { name: 'Soda', category: 'Drink', price: 2.50 },
    { name: 'Croissant', category: 'Bakery', price: 3.00 },
    { name: 'Danish', category: 'Bakery', price: 4.00 },
    { name: 'Muffin', category: 'Bakery', price: 3.50 },
    { name: 'Scone', category: 'Bakery', price: 3.25 },
    { name: 'Sandwich', category: 'Food', price: 7.50 },
    { name: 'Salad', category: 'Food', price: 8.00 },
    { name: 'Wrap', category: 'Food', price: 6.50 },
    { name: 'Soup', category: 'Food', price: 5.00 },
  ]

  for (const item of menuItems) {
    await prisma.menuItem.upsert({
      where: { id: item.name === 'Coffee' ? 1 : undefined },
      update: {},
      create: item,
    })
  }

  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
