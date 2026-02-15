import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing item id' })
  }

  try {
    await prisma.menuItem.delete({
      where: { id: parseInt(id, 10) },
    })
    return { success: true }
  } catch (e) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Menu item not found',
    })
  }
})
