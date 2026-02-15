import prisma from '~/server/utils/prisma'
import { getUploadsDir } from '~/server/utils/uploads'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

export default defineEventHandler(async (event) => {
  try {
    const formData = await readMultipartFormData(event)
    
    if (!formData || formData.length === 0) {
      throw createError({
        statusCode: 400,
        statusMessage: 'No form data provided',
      })
    }

    let name = ''
    let price: number | null = null
    let category = ''
    let imageFile: any = null

    // Parse form data
    for (const field of formData) {
      if (field.name === 'name' && field.data) {
        name = field.data.toString()
      } else if (field.name === 'price' && field.data) {
        price = parseFloat(field.data.toString())
      } else if (field.name === 'category' && field.data) {
        category = field.data.toString()
      } else if (field.name === 'image' && field.filename) {
        imageFile = field
      }
    }

    // Validate required fields
    if (!name || price === null || !category) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Missing required fields: name, price, or category',
      })
    }

    // Handle image upload (served via GET /api/uploads/[...name])
    let imagePath: string | null = null
    if (imageFile && imageFile.filename) {
      const uploadsDir = getUploadsDir()
      await mkdir(uploadsDir, { recursive: true })
      const fileExtension = imageFile.filename.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExtension}`
      const filePath = join(uploadsDir, fileName)
      await writeFile(filePath, imageFile.data)
      imagePath = `/api/uploads/${fileName}`
    }

    // Create menu item in database
    const menuItem = await prisma.menuItem.create({
      data: {
        name,
        price,
        category,
        imagePath,
      },
    })

    return {
      success: true,
      data: menuItem,
    }
  } catch (error: any) {
    if (error.statusCode) {
      throw error
    }
    throw createError({
      statusCode: 500,
      statusMessage: error.message || 'Failed to create menu item',
    })
  }
})
