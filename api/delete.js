import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'soulove-super-secret-jwt-2026'
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
const SECRET_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
const JWT_TOKEN = process.env.SERVICE_ROLE_JWT || ''

const storageHeaders = {
  apikey: SECRET_KEY,
  Authorization: `Bearer ${JWT_TOKEN || SECRET_KEY}`,
}

function extractObjectPath(fileUrl) {
  let objectPath = ''
  if (fileUrl.includes('/storage/v1/object/')) {
    objectPath =
      fileUrl.split('/object/public/site-media/')[1] ||
      fileUrl.split('/object/site-media/')[1] ||
      ''
  } else if (fileUrl.includes('/api/media?')) {
    try {
      const parsed = new URL(fileUrl, 'https://soulove.local')
      objectPath = parsed.searchParams.get('path') || ''
    } catch {
      objectPath = ''
    }
  }
  if (!objectPath) return ''
  try {
    objectPath = decodeURIComponent(objectPath.split('?')[0])
  } catch {
    return ''
  }
  if (objectPath.includes('..') || objectPath.includes('\\') || objectPath.includes('\0') || objectPath.startsWith('/')) {
    return ''
  }
  return objectPath
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Cache-Control', 'no-store')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' })

  const { fileUrl } = req.body || {}
  if (!fileUrl || typeof fileUrl !== 'string') {
    return res.status(400).json({ error: 'رابط الملف غير موجود' })
  }

  const objectPath = extractObjectPath(fileUrl)
  if (!objectPath) {
    return res.status(200).json({ success: true, skipped: true })
  }

  const fileOwnerSlug = objectPath.split('/')[0] || ''

  // Enforce JWT tenant isolation — prevent deleting another tenant's files (or soulove's shared seed media)
  const authHeader = req.headers.authorization || ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  let decoded = null
  if (token) {
    try {
      decoded = jwt.verify(token, JWT_SECRET)
    } catch {
      decoded = null
    }
  }

  if (!decoded || (decoded.role !== 'super_admin' && decoded.slug !== fileOwnerSlug)) {
    return res.status(401).json({ error: 'غير مصرح بحذف هذا الملف' })
  }

  // Delete from Supabase Storage
  try {
    const delRes = await fetch(`${SUPABASE_URL}/storage/v1/object/site-media/${objectPath}`, {
      method: 'DELETE',
      headers: storageHeaders,
    })
    if (!delRes.ok && delRes.status !== 404) {
      return res.status(delRes.status).json({ error: 'فشل حذف الملف من التخزين' })
    }
  } catch {
    return res.status(500).json({ error: 'تعذّر الاتصال بخدمة التخزين' })
  }

  return res.status(200).json({ success: true })
}
