import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  try {
    const menuItems = await prisma.menuItem.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })
    return menuItems
  } catch (error) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch menu items',
    })
  }
})
