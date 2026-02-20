import prisma from '~/server/utils/prisma'

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')
    if (!id) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Promotion ID is required',
      })
    }

    const idNum = parseInt(id, 10)
    if (isNaN(idNum)) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid promotion ID',
      })
    }

    const body = await readBody(event)
    const { name, code, type, value, validUntil } = body

    const data: Record<string, unknown> = {}
    if (name != null && typeof name === 'string') data.name = name.trim()
    if (code != null && typeof code === 'string') data.code = code.trim() ? code.trim().toUpperCase() : null
    if (type != null) data.type = type === 'fixed' ? 'fixed' : 'percent'
    if (value != null) data.value = Number(value) ?? 0
    if (validUntil !== undefined) data.validUntil = validUntil && String(validUntil).trim() ? String(validUntil).trim() : null

    if (Object.keys(data).length === 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'No fields to update',
      })
    }

    const promotion = await prisma.promotion.update({
      where: { id: idNum },
      data,
    })

    return promotion
  } catch (error: any) {
    if (error.statusCode) throw error
    if (error.code === 'P2025') {
      throw createError({
        statusCode: 404,
        statusMessage: 'Promotion not found',
      })
    }
    throw createError({
      statusCode: 500,
      statusMessage: error.message || 'Failed to update promotion',
    })
  }
})
