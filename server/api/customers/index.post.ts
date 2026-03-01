import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  try {
    if (!prisma?.customer) {
      throw createError({
        statusCode: 503,
        statusMessage: 'Database not ready. Stop the app, run: npm run prisma:generate && npm run prisma:migrate, then restart.',
      })
    }

    const body = await readBody(event)
    const { name, email, phone, tier, points } = body

    if (!name || !email) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Name and email are required',
      })
    }

    const customer = await prisma.customer.create({
      data: {
        name: String(name).trim(),
        email: String(email).trim(),
        phone: phone ? String(phone).trim() : null,
        tier: tier || 'bronze',
        points: points != null ? Number(points) : 0,
      },
    })

    return customer
  } catch (error: any) {
    if (error.statusCode) throw error
    throw createError({
      statusCode: 500,
      statusMessage: error.message || 'Failed to create customer',
    })
  }
})
