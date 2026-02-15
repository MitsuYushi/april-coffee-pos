import { readFile } from 'fs/promises'
import { getUploadFilePath } from '~/server/utils/uploads'

const MIMES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
}

export default defineEventHandler(async (event) => {
  const nameParam = getRouterParam(event, 'name')
  const name = Array.isArray(nameParam) ? nameParam.join('/') : (nameParam || '')
  if (!name || name.includes('..')) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid file name' })
  }

  const filePath = getUploadFilePath(name)
  try {
    const buffer = await readFile(filePath)
    const ext = (name.split('.').pop() || '').toLowerCase()
    const contentType = MIMES[ext] || 'application/octet-stream'
    setHeader(event, 'content-type', contentType)
    setHeader(event, 'cache-control', 'public, max-age=86400')
    return buffer
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Not found' })
  }
})
