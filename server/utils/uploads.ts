import { join } from 'path'

const UPLOADS_DIR = join(process.cwd(), 'public', 'uploads')

export function getUploadsDir() {
  return UPLOADS_DIR
}

export function getUploadFilePath(fileName: string) {
  // Prevent path traversal
  const safe = fileName.replace(/\.\./g, '').replace(/^\/+/, '')
  return join(UPLOADS_DIR, safe)
}
