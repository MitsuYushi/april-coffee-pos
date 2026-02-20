import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { name, code, type, value, validUntil } = body

    if (!name || typeof name !== 'string' || !name.trim()) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Name is required',
      })
    }
    const codeStr = code && String(code).trim() ? String(code).trim().toUpperCase() : null
    if (!codeStr) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Discount code is required',
      })
    }

    const promotion = await prisma.promotion.create({
      data: {
        name: String(name).trim(),
        code: codeStr,
        type: type === 'fixed' ? 'fixed' : 'percent',
        value: Number(value) ?? 0,
        validUntil: validUntil && String(validUntil).trim() ? String(validUntil).trim() : null,
      },
    })

    return promotion
  } catch (error: any) {
    if (error.statusCode) throw error
    throw createError({
      statusCode: 500,
      statusMessage: error.message || 'Failed to create promotion',
    })
  }
})
