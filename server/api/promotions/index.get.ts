import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  try {
    const promotions = await prisma.promotion.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })
    return promotions
  } catch (error) {
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch promotions',
    })
  }
})
