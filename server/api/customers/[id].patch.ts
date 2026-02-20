import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')
    if (!id) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Customer ID is required',
      })
    }

    const body = await readBody(event)
    const { addPoints } = body

    const customerId = parseInt(id, 10)
    if (isNaN(customerId)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid customer ID',
      })
    }

    const pointsToAdd = Math.max(0, Math.floor(Number(addPoints) || 0))
    if (pointsToAdd === 0) {
      const customer = await prisma.customer.findUnique({
        where: { id: customerId },
      })
      return customer
    }

    const customer = await prisma.customer.update({
      where: { id: customerId },
      data: {
        points: { increment: pointsToAdd },
      },
    })

    return customer
  } catch (error: any) {
    if (error.statusCode) throw error
    if (error.code === 'P2025') {
      throw createError({
        statusCode: 404,
        statusMessage: 'Customer not found',
      })
    }
    throw createError({
      statusCode: 500,
      statusMessage: error.message || 'Failed to update customer',
    })
  }
})
