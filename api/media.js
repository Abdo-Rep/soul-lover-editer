import { Readable } from 'stream'
import { pipeline } from 'stream/promises'

export const config = {
  api: {
    responseLimit: false,
  },
}

function isSafeMediaPath(filePath) {
  if (!filePath || typeof filePath !== 'string') return false
  let decoded = filePath
  try {
    decoded = decodeURIComponent(filePath)
  } catch {
    return false
  }
  if (
    decoded.includes('..') ||
    decoded.includes('\\') ||
    decoded.includes('\0') ||
    decoded.startsWith('/') ||
    /^[a-z]+:/i.test(decoded)
  ) {
    return false
  }
  return true
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range')
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length, Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).json({ error: 'Method Not Allowed' })

  const filePath = req.query.path
  if (!isSafeMediaPath(filePath)) return res.status(400).json({ error: 'Invalid or missing path' })

  const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
  const targetUrl = `${SUPABASE_URL}/storage/v1/object/public/site-media/${filePath}`

  try {
    const upstreamHeaders = {}
    if (req.headers.range) {
      upstreamHeaders.range = req.headers.range
    }

    let upstream = await fetch(targetUrl, {
      method: req.method,
      headers: upstreamHeaders,
    })

    // Fallback during storage migration if object is not yet replicated to 8000
    if (!upstream.ok && upstream.status !== 206) {
      const fallbackUrl = `http://31.220.93.65:9000/storage/v1/object/public/site-media/${filePath}`
      const fallbackUpstream = await fetch(fallbackUrl, {
        method: req.method,
        headers: upstreamHeaders,
      })
      if (fallbackUpstream.ok || fallbackUpstream.status === 206) {
        upstream = fallbackUpstream
      }
    }

    if (!upstream.ok && upstream.status !== 206) {
      return res.status(upstream.status).json({ error: 'File not found' })
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream'
    const contentLength = upstream.headers.get('content-length')
    const contentRange = upstream.headers.get('content-range')
    const acceptRanges = upstream.headers.get('accept-ranges') || 'bytes'

    res.setHeader('Content-Type', contentType)
    res.setHeader('Accept-Ranges', acceptRanges)
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    if (contentLength) res.setHeader('Content-Length', contentLength)
    if (contentRange) res.setHeader('Content-Range', contentRange)

    if (req.method === 'HEAD') {
      return res.status(upstream.status).end()
    }

    res.status(upstream.status)
    if (upstream.body && typeof Readable.fromWeb === 'function') {
      try {
        await pipeline(Readable.fromWeb(upstream.body), res)
      } catch (streamErr) {
        if (streamErr?.code !== 'ERR_STREAM_PREMATURE_CLOSE' && streamErr?.name !== 'AbortError') {
          throw streamErr
        }
      }
    } else {
      const arrayBuf = await upstream.arrayBuffer()
      res.end(Buffer.from(arrayBuf))
    }
  } catch (err) {
    console.error('Media proxy error:', err)
    return res.status(500).json({ error: 'Failed to fetch media' })
  }
}
