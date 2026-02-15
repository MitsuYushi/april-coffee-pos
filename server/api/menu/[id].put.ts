import prisma from '~/server/utils/prisma'
import { getUploadsDir } from '~/server/utils/uploads'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

function parseMultipartFields(formData: any[]) {
  let name = ''
  let price: number | null = null
  let category = ''
  let imageFile: any = null
  for (const field of formData) {
    if (field.name === 'name' && field.data) name = field.data.toString()
    else if (field.name === 'price' && field.data) price = parseFloat(field.data.toString())
    else if (field.name === 'category' && field.data) category = field.data.toString()
    else if (field.name === 'image' && field.filename) imageFile = field
  }
  return { name, price, category, imageFile }
}

async function saveUploadedImage(imageFile: any): Promise<string | null> {
  if (!imageFile || !imageFile.filename) return null
  const uploadsDir = getUploadsDir()
  await mkdir(uploadsDir, { recursive: true })
  const ext = imageFile.filename.split('.').pop()
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`
  const filePath = join(uploadsDir, fileName)
  await writeFile(filePath, imageFile.data)
  return `/api/uploads/${fileName}`
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing item id' })
  }

  const idNum = parseInt(id, 10)
  if (Number.isNaN(idNum)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid item id' })
  }

  const contentType = getHeader(event, 'content-type') || ''

  let name: string
  let price: number
  let category: string
  let imagePath: string | null | undefined = undefined

  if (contentType.includes('multipart/form-data')) {
    const formData = await readMultipartFormData(event)
    if (!formData || formData.length === 0) {
      throw createError({ statusCode: 400, statusMessage: 'No form data provided' })
    }
    const parsed = parseMultipartFields(formData)
    name = String(parsed.name || '').trim()
    price = parsed.price != null ? Number(parsed.price) : NaN
    category = String(parsed.category || '').trim()
    if (parsed.imageFile && parsed.imageFile.filename) {
      imagePath = await saveUploadedImage(parsed.imageFile)
    }
  } else {
    const body = await readBody(event)
    if (!body || typeof body.name !== 'string' || body.price == null) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid body: name (string) and price (number) required',
      })
    }
    name = String(body.name).trim()
    price = Number(body.price)
    category = body.category ? String(body.category).trim() : ''
  }

  if (!name || Number.isNaN(price) || price < 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Name must be non-empty and price must be a positive number',
    })
  }

  try {
    const existing = await prisma.menuItem.findUnique({ where: { id: idNum } })
    if (!existing) {
      throw createError({ statusCode: 404, statusMessage: 'Menu item not found' })
    }

    const menuItem = await prisma.menuItem.update({
      where: { id: idNum },
      data: {
        name,
        price,
        category: category || existing.category,
        ...(imagePath !== undefined && { imagePath: imagePath ?? existing.imagePath }),
      },
    })
    return { success: true, data: menuItem }
  } catch (e: any) {
    if (e.statusCode) throw e
    throw createError({
      statusCode: 404,
      statusMessage: 'Menu item not found',
    })
  }
})
