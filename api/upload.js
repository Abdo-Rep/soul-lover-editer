import path from 'path'
import jwt from 'jsonwebtoken'

export const config = {
  api: {
    bodyParser: false,
  },
}

const JWT_SECRET = process.env.JWT_SECRET || 'soulove-super-secret-jwt-2026'
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
const SECRET_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
const JWT_TOKEN = process.env.SERVICE_ROLE_JWT || ''

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024 // 15MB
const ALLOWED_EXTENSIONS = new Set([
  '.webp', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.avif', '.bmp', '.heic', '.heif', '.ico', '.tiff', '.tif',
  '.mp3', '.mpga', '.wav', '.ogg', '.opus', '.m4a', '.aac', '.webm', '.3gp', '.flac',
])

const storageHeaders = {
  apikey: SECRET_KEY,
  Authorization: `Bearer ${JWT_TOKEN || SECRET_KEY}`,
}

function getExt(filename) {
  return path.extname(filename || '').toLowerCase()
}

function getMime(ext) {
  const map = {
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.avif': 'image/avif',
    '.bmp': 'image/bmp',
    '.heic': 'image/heic',
    '.heif': 'image/heif',
    '.ico': 'image/x-icon',
    '.tiff': 'image/tiff',
    '.tif': 'image/tiff',
    '.mp3': 'audio/mpeg',
    '.mpga': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.opus': 'audio/ogg',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.webm': 'audio/webm',
    '.3gp': 'audio/3gpp',
  }
  return map[ext] || 'application/octet-stream'
}

async function ensureBucket() {
  try {
    await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
      method: 'POST',
      headers: { ...storageHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'site-media', name: 'site-media', public: true }),
    })
  } catch {
    // Bucket may already exist — ignore
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-category, x-slug')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' })

  const category = (req.query.category || req.headers['x-category'] || 'gallery').replace(/[^a-z0-9_-]/gi, '')
  const slug = (req.query.slug || req.headers['x-slug'] || '').replace(/[^a-z0-9_-]/gi, '')

  if (!slug) {
    return res.status(400).json({ error: 'معرف الموقع مطلوب' })
  }

  // Enforce JWT tenant isolation for uploads
  const authHeader = req.headers.authorization || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  let authorized = false
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET)
      if (decoded && (decoded.role === 'super_admin' || decoded.slug === slug)) {
        authorized = true
      }
    } catch {
      authorized = false
    }
  }
  if (!authorized) {
    return res.status(401).json({ error: 'غير مصرح برفع الملفات — يرجى إعادة تسجيل الدخول' })
  }

  try {
    const chunks = []
    let totalBytes = 0
    for await (const chunk of req) {
      totalBytes += chunk.length
      if (totalBytes > MAX_UPLOAD_BYTES) {
        return res.status(413).json({ error: 'حجم الملف يتجاوز الحد المسموح (15 ميجابايت)' })
      }
      chunks.push(chunk)
    }
    const buffer = Buffer.concat(chunks)
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'الملف فارغ' })
    }

    let fileData = buffer
    const contentType = req.headers['content-type'] || ''

    let ext = '.jpg'
    const bufferHead = buffer.slice(0, 2048).toString('binary')
    const filenameMatch = bufferHead.match(/filename="([^"]+)"/i)
    const originalName = filenameMatch ? filenameMatch[1] : (req.query.fileName || '')

    if (originalName) {
      const parsedExt = getExt(originalName)
      if (parsedExt) ext = parsedExt
    } else if (contentType.includes('image/png')) ext = '.png'
    else if (contentType.includes('image/webp')) ext = '.webp'
    else if (contentType.includes('image/gif')) ext = '.gif'
    else if (contentType.includes('image/svg')) ext = '.svg'
    else if (contentType.includes('image/avif')) ext = '.avif'
    else if (contentType.includes('image/bmp')) ext = '.bmp'
    else if (contentType.includes('image/heic') || contentType.includes('image/heif')) ext = '.heic'
    else if (contentType.includes('audio/webm')) ext = '.webm'
    else if (contentType.includes('audio/mpeg') || contentType.includes('audio/mp3')) ext = '.mp3'
    else if (contentType.includes('audio/mp4') || contentType.includes('audio/m4a')) ext = '.m4a'
    else if (contentType.includes('audio/ogg')) ext = '.ogg'
    else if (contentType.includes('audio/wav')) ext = '.wav'

    if (contentType.includes('boundary=')) {
      const boundaryStr = '--' + contentType.split('boundary=')[1].split(';')[0].trim()
      const boundaryBuf = Buffer.from(boundaryStr)
      const firstBoundaryIdx = buffer.indexOf(boundaryBuf)
      if (firstBoundaryIdx !== -1) {
        const headerEndIdx = buffer.indexOf('\r\n\r\n', firstBoundaryIdx)
        if (headerEndIdx !== -1) {
          const dataStart = headerEndIdx + 4
          const lastBoundaryIdx = buffer.lastIndexOf(boundaryBuf)
          if (lastBoundaryIdx > dataStart) {
            let dataEnd = lastBoundaryIdx
            if (buffer[dataEnd - 1] === 0x0a && buffer[dataEnd - 2] === 0x0d) {
              dataEnd -= 2
            }
            fileData = buffer.slice(dataStart, dataEnd)
          }
        }
      }
    }

    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return res.status(400).json({ error: 'نوع الملف غير مدعوم (صور أو صوتيات فقط)' })
    }

    const mime = getMime(ext)
    const timestamp = Date.now()
    const filename = `${category}-${timestamp}${ext}`
    const objectPath = `${slug}/${category}/${filename}`
    const uploadUrl = `${SUPABASE_URL}/storage/v1/object/site-media/${objectPath}`

    let uploadRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        ...storageHeaders,
        'Content-Type': mime,
        'x-upsert': 'true',
      },
      body: fileData,
    })

    // Only attempt bucket creation if storage reported missing bucket
    if (!uploadRes.ok && (uploadRes.status === 404 || uploadRes.status === 400)) {
      await ensureBucket()
      uploadRes = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          ...storageHeaders,
          'Content-Type': mime,
          'x-upsert': 'true',
        },
        body: fileData,
      })
    }

    if (uploadRes.ok) {
      const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/site-media/${objectPath}`
      return res.status(200).json({ success: true, url: publicUrl })
    } else {
      const errText = await uploadRes.text().catch(() => '')
      console.error('Supabase upload failed:', uploadRes.status, errText)
      return res.status(500).json({ error: `فشل رفع الملف على التخزين (${uploadRes.status})` })
    }
  } catch (uploadErr) {
    console.error('Upload handler error:', uploadErr)
    return res.status(500).json({ error: 'خطأ داخلي أثناء رفع الملف' })
  }
}
