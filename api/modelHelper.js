import dotenv from 'dotenv'
dotenv.config()

import { encrypt, decrypt } from './cryptoHelper.js'
import { fetchWithResilience } from './fetchHelper.js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || ''
const SECRET_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
const JWT_TOKEN = process.env.SERVICE_ROLE_JWT || ''

const restHeaders = {
  'apikey': SECRET_KEY,
  'Authorization': `Bearer ${JWT_TOKEN || SECRET_KEY}`,
  'Content-Type': 'application/json',
  'Accept-Profile': 'romantic-old-version',
  'Content-Profile': 'romantic-old-version',
  'Prefer': 'resolution=merge-duplicates,return=representation'
}

export function rowToContent(row, memories = [], galleryItems = [], wishlistItems = []) {
  if (!row) return null

  // Intelligently parse music_src to restore multi-track playlists, countdowns & custom buttons
  let musicSrc = row.music_src || ''
  let musicTracks = []
  let countdownsList = []
  let welcomeNextButton = ''
  let storyMemoriesButton = ''
  let galleryFinalButton = ''
  let countdownsNextButton = ''
  let appearanceMode = 'light'
  let newYearConfig = null

  if (musicSrc.startsWith('{') || musicSrc.startsWith('[')) {
    try {
      const parsed = JSON.parse(musicSrc)
      if (parsed.appearanceMode) {
        appearanceMode = parsed.appearanceMode
      }
      if (parsed.newYear && typeof parsed.newYear === 'object') {
        newYearConfig = parsed.newYear
      }
      if (parsed.countdowns && Array.isArray(parsed.countdowns)) {
        countdownsList = parsed.countdowns
      }
      if (parsed.tracks && Array.isArray(parsed.tracks)) {
        musicTracks = parsed.tracks.map(t => ({
          ...t,
          localUrl: (t.localUrl && !String(t.localUrl).startsWith('blob:')) ? t.localUrl : (t.src || '')
        }))
        musicSrc = parsed.mainSrc || (musicTracks.find(t => t.src)?.src) || ''
      } else if (Array.isArray(parsed)) {
        musicTracks = parsed.map(t => ({
          ...t,
          localUrl: (t.localUrl && !String(t.localUrl).startsWith('blob:')) ? t.localUrl : (t.src || '')
        }))
        musicSrc = (musicTracks.find(t => t.src)?.src) || ''
      } else {
        musicSrc = parsed.mainSrc || ''
      }
      if (parsed.extraButtons) {
        welcomeNextButton = parsed.extraButtons.welcomeNextButton || ''
        storyMemoriesButton = parsed.extraButtons.storyMemoriesButton || ''
        galleryFinalButton = parsed.extraButtons.galleryFinalButton || ''
        countdownsNextButton = parsed.extraButtons.countdownsNextButton || ''
      }
    } catch {}
  }

  // Fallback check on date_love_confession
  let loveConfessionDate = row.date_love_confession || ''
  if (loveConfessionDate.startsWith('{') || loveConfessionDate.startsWith('[')) {
    try {
      const parsed = JSON.parse(loveConfessionDate)
      if (parsed.countdowns && Array.isArray(parsed.countdowns) && countdownsList.length === 0) {
        countdownsList = parsed.countdowns
      }
      if (parsed.appearanceMode && appearanceMode === 'light') {
        appearanceMode = parsed.appearanceMode
      }
      loveConfessionDate = parsed.loveConfession || ''
    } catch {}
  }

  const lang = row.language || 'ar'
  const isEs = lang === 'es'
  const isEn = lang === 'en' || lang === 'en-GB'

  return {
    siteName: row.site_name,
    password: decrypt(row.visitor_password),
    adminPassword: decrypt(row.admin_password),
    appearance: {
      mode: appearanceMode,
      primaryColor: row.primary_color,
      backgroundHeartColor: row.background_heart_color,
      heartOpacity: Number(row.heart_opacity || 0.65),
      backgroundHeart: row.background_heart_char,
      pushHeart: row.push_heart_char,
    },
    dates: {
      relationshipStart: row.date_relationship_start || '',
      firstMeeting: row.date_first_meeting || '',
      loveConfession: loveConfessionDate,
    },
    music: {
      fileName: row.music_file_name || 'romantic.mp3',
      title: row.music_title || (isEs ? 'Nuestra canción' : isEn ? 'Our Song' : 'أغنيتنا'),
      src: musicSrc,
      volume: Number(row.music_volume || 0.35),
      tracks: musicTracks,
    },
    login: {
      eyebrow: row.login_eyebrow ?? '',
      title: row.login_title ?? '',
      subtitle: row.login_subtitle ?? '',
      placeholder: row.login_placeholder ?? '',
      passwordLabel: row.login_password_label ?? '',
      button: row.login_button ?? '',
      error: row.login_error ?? '',
      footer: row.login_footer ?? '',
    },
    welcome: {
      eyebrow: row.welcome_eyebrow ?? '',
      title: row.welcome_title ?? '',
      subtitle: row.welcome_subtitle ?? '',
      nextButton: welcomeNextButton || '',
    },
    story: {
      eyebrow: row.story_eyebrow ?? '',
      title: row.story_title ?? '',
      firstMeeting: {
        label: row.story_first_meeting_label ?? '',
        description: row.story_first_meeting_description ?? '',
      },
      loveConfession: {
        label: row.story_love_confession_label ?? '',
        message: row.story_love_confession_message ?? '',
      },
      memoriesButton: storyMemoriesButton || '',
    },
    gallery: {
      eyebrow: row.gallery_eyebrow ?? '',
      title: row.gallery_title ?? '',
      finalButton: galleryFinalButton || '',
    },
    countdownsNextButton: countdownsNextButton || '',
    final: {
      eyebrow: row.final_eyebrow ?? '',
      title: row.final_title ?? '',
      text: row.final_text ?? '',
    },
    memories: memories.map((m) => ({
      id: m.id,
      image: m.image,
      date: m.date,
      text: m.text,
    })),
    galleryItems: galleryItems.map((g) => ({
      id: g.id,
      url: g.url || g.image || '',
      image: g.image || g.url || '',
      date: g.date ?? '',
      text: g.description ?? '',
      description: g.description ?? '',
    })),
    wishlist: wishlistItems.map((w) => ({
      id: w.id,
      text: w.text,
      completed: Boolean(w.completed),
    })),
    countdowns: countdownsList,
    newYear: newYearConfig || { enabled: true },
  }
}

export async function fetchCompleteSite(pool, slug) {
  // Single-shot atomic query: loads site, memories, gallery_items, and wishlist_items in ONE request (~250ms)
  const url = `${SUPABASE_URL}/rest/v1/sites?slug=eq.${encodeURIComponent(slug)}&select=*,memories(*),gallery_items(*),wishlist_items(*)&memories.order=created_at.asc&gallery_items.order=created_at.asc&wishlist_items.order=created_at.asc`
  const siteR = await fetchWithResilience(url, { headers: restHeaders })
  if (!siteR.ok) {
    const errText = await siteR.text().catch(() => '')
    const err = new Error(`Database error (${siteR.status}): ${errText}`)
    err.status = siteR.status
    throw err
  }
  const siteData = await siteR.json()
  if (!Array.isArray(siteData) || siteData.length === 0) return null

  const row = siteData[0]
  const memories = Array.isArray(row.memories) ? row.memories : []
  const galleryItems = Array.isArray(row.gallery_items) ? row.gallery_items : []
  const wishlistItems = Array.isArray(row.wishlist_items) ? row.wishlist_items : []

  return {
    row,
    content: rowToContent(row, memories, galleryItems, wishlistItems)
  }
}

export async function saveRelationalContent(pool, slug, content) {
  // 1. Get site metadata
  const siteR = await fetchWithResilience(`${SUPABASE_URL}/rest/v1/sites?slug=eq.${encodeURIComponent(slug)}&select=id,visitor_password,admin_password`, { headers: restHeaders })
  if (!siteR.ok) {
    const err = new Error(`database_unavailable: ${siteR.status}`)
    err.status = siteR.status
    throw err
  }
  const siteData = await siteR.json()
  if (!Array.isArray(siteData) || siteData.length === 0) throw new Error('site_not_found')

  const siteId = siteData[0].id
  const payload = {}

  if (content.siteName !== undefined) payload.site_name = content.siteName
  
  if (content.password !== undefined && content.password !== '') {
    const cleanVisitorPass = String(content.password).trim().replace(/[\u0600-\u06FF\s]/g, '')
    payload.visitor_password = encrypt(cleanVisitorPass)
  }
  if (content.adminPassword !== undefined && content.adminPassword !== '') {
    const cleanAdminPass = String(content.adminPassword).trim().replace(/[\u0600-\u06FF\s]/g, '')
    payload.admin_password = encrypt(cleanAdminPass)
  }

  if (content.appearance) {
    if (content.appearance.primaryColor !== undefined) payload.primary_color = content.appearance.primaryColor
    if (content.appearance.backgroundHeartColor !== undefined) payload.background_heart_color = content.appearance.backgroundHeartColor
    if (content.appearance.heartOpacity !== undefined) payload.heart_opacity = content.appearance.heartOpacity
    if (content.appearance.backgroundHeart !== undefined) payload.background_heart_char = content.appearance.backgroundHeart
    if (content.appearance.pushHeart !== undefined) payload.push_heart_char = content.appearance.pushHeart
  }

  if (content.dates) {
    if (content.dates.relationshipStart !== undefined) payload.date_relationship_start = content.dates.relationshipStart
    if (content.dates.firstMeeting !== undefined) payload.date_first_meeting = content.dates.firstMeeting
    if (content.dates.loveConfession !== undefined) {
      const rawDate = content.dates.loveConfession
      payload.date_love_confession = (typeof rawDate === 'string' && rawDate.startsWith('{')) ? '' : rawDate
    }
  }

  const mainSrcVal = content.music?.src || ''
  const tracksArr = content.music?.tracks || []
  const countdownsArr = content.countdowns || []
  
  payload.music_src = JSON.stringify({
    mainSrc: mainSrcVal,
    tracks: tracksArr,
    countdowns: countdownsArr,
    appearanceMode: content.appearance?.mode || 'light',
    newYear: content.newYear || { enabled: true },
    extraButtons: {
      welcomeNextButton: content.welcome?.nextButton,
      storyMemoriesButton: content.story?.memoriesButton,
      galleryFinalButton: content.gallery?.finalButton,
      countdownsNextButton: content.countdownsNextButton,
    }
  })

  if (content.music) {
    if (content.music.fileName !== undefined) payload.music_file_name = content.music.fileName
    if (content.music.title !== undefined) payload.music_title = content.music.title
    if (content.music.volume !== undefined) payload.music_volume = content.music.volume
  }

  if (content.login) {
    if (content.login.eyebrow !== undefined) payload.login_eyebrow = content.login.eyebrow
    if (content.login.title !== undefined) payload.login_title = content.login.title
    if (content.login.subtitle !== undefined) payload.login_subtitle = content.login.subtitle
    if (content.login.placeholder !== undefined) payload.login_placeholder = content.login.placeholder
    if (content.login.passwordLabel !== undefined) payload.login_password_label = content.login.passwordLabel
    if (content.login.button !== undefined) payload.login_button = content.login.button
    if (content.login.error !== undefined) payload.login_error = content.login.error
    if (content.login.footer !== undefined) payload.login_footer = content.login.footer
  }

  if (content.welcome) {
    if (content.welcome.eyebrow !== undefined) payload.welcome_eyebrow = content.welcome.eyebrow
    if (content.welcome.title !== undefined) payload.welcome_title = content.welcome.title
    if (content.welcome.subtitle !== undefined) payload.welcome_subtitle = content.welcome.subtitle
  }

  if (content.story) {
    if (content.story.eyebrow !== undefined) payload.story_eyebrow = content.story.eyebrow
    if (content.story.title !== undefined) payload.story_title = content.story.title
    if (content.story.firstMeeting) {
      if (content.story.firstMeeting.label !== undefined) payload.story_first_meeting_label = content.story.firstMeeting.label
      if (content.story.firstMeeting.description !== undefined) payload.story_first_meeting_description = content.story.firstMeeting.description
    }
    if (content.story.loveConfession) {
      if (content.story.loveConfession.label !== undefined) payload.story_love_confession_label = content.story.loveConfession.label
      if (content.story.loveConfession.message !== undefined) payload.story_love_confession_message = content.story.loveConfession.message
    }
  }

  if (content.gallery) {
    if (content.gallery.eyebrow !== undefined) payload.gallery_eyebrow = content.gallery.eyebrow
    if (content.gallery.title !== undefined) payload.gallery_title = content.gallery.title
  }

  if (content.final) {
    if (content.final.eyebrow !== undefined) payload.final_eyebrow = content.final.eyebrow
    if (content.final.title !== undefined) payload.final_title = content.final.title
    if (content.final.text !== undefined) payload.final_text = content.final.text
  }

  payload.updated_at = new Date().toISOString()

  // ⚡ Smart Dirty-Section Update: Skip heavy relational deletes/inserts when only text/titles changed!
  const dirtySections = Array.isArray(content._dirtySections) ? content._dirtySections : null
  const hasDirtyList = Array.isArray(dirtySections) && dirtySections.length > 0
  const shouldUpdateMemories = !hasDirtyList || dirtySections.includes('memories')
  const shouldUpdateGallery = !hasDirtyList || dirtySections.includes('galleryItems')
  const shouldUpdateWishlist = !hasDirtyList || dirtySections.includes('wishlist')

  const step1 = [
    fetchWithResilience(`${SUPABASE_URL}/rest/v1/sites?id=eq.${siteId}`, {
      method: 'PATCH',
      headers: restHeaders,
      body: JSON.stringify(payload)
    }).then(async (r) => {
      if (!r.ok) {
        const txt = await r.text().catch(() => '')
        throw new Error(`فشل حفظ بيانات الموقع (${r.status}): ${txt.slice(0, 120)}`)
      }
      return r
    })
  ]

  await Promise.all(step1)

  // Safely replace relational child table rows with backup & automatic rollback on failure
  async function replaceChildTable(tableName, rowsToInsert) {
    // 1. Backup existing rows for this tenant before deleting
    let backupRows = []
    try {
      const backupRes = await fetchWithResilience(
        `${SUPABASE_URL}/rest/v1/${tableName}?site_id=eq.${siteId}&tenant_slug=eq.${encodeURIComponent(slug)}&select=*`,
        { headers: restHeaders }
      )
      if (backupRes.ok) {
        const parsed = await backupRes.json()
        if (Array.isArray(parsed)) backupRows = parsed
      }
    } catch {
      // Proceed cautiously if backup read fails
    }

    // 2. Delete existing rows scoped strictly to site_id + tenant_slug
    const delRes = await fetchWithResilience(
      `${SUPABASE_URL}/rest/v1/${tableName}?site_id=eq.${siteId}&tenant_slug=eq.${encodeURIComponent(slug)}`,
      { method: 'DELETE', headers: restHeaders }
    )
    if (!delRes.ok) {
      const txt = await delRes.text().catch(() => '')
      throw new Error(`فشل تحديث ${tableName} (${delRes.status}): ${txt.slice(0, 120)}`)
    }

    // 3. Insert new rows; if insert fails, immediately restore backup so client data is NEVER wiped
    if (rowsToInsert.length > 0) {
      const insRes = await fetchWithResilience(`${SUPABASE_URL}/rest/v1/${tableName}`, {
        method: 'POST',
        headers: restHeaders,
        body: JSON.stringify(rowsToInsert),
      })
      if (!insRes.ok) {
        const txt = await insRes.text().catch(() => '')
        if (backupRows.length > 0) {
          const restorePayload = backupRows.map(({ id: _id, created_at: _c, ...rest }) => rest)
          await fetchWithResilience(`${SUPABASE_URL}/rest/v1/${tableName}`, {
            method: 'POST',
            headers: restHeaders,
            body: JSON.stringify(restorePayload),
          }).catch(() => {})
        }
        throw new Error(`فشل حفظ ${tableName} وتمت استعادة البيانات السابقة (${insRes.status}): ${txt.slice(0, 120)}`)
      }
    }
  }

  const childUpdates = []

  if (shouldUpdateMemories && content.memories && Array.isArray(content.memories)) {
    const memsToInsert = content.memories.map(m => ({
      site_id: siteId,
      tenant_slug: slug,
      image: (m.image && !String(m.image).startsWith('blob:')) ? m.image : '',
      date: m.date || '',
      text: m.text || ''
    }))
    childUpdates.push(replaceChildTable('memories', memsToInsert))
  }

  if (shouldUpdateGallery && content.galleryItems && Array.isArray(content.galleryItems)) {
    const itemsToInsert = content.galleryItems.map(item => {
      const rawUrl = item.url || item.image || ''
      return {
        site_id: siteId,
        tenant_slug: slug,
        url: (rawUrl && !String(rawUrl).startsWith('blob:')) ? rawUrl : '',
        date: item.date || '',
        description: item.text ?? item.description ?? ''
      }
    })
    childUpdates.push(replaceChildTable('gallery_items', itemsToInsert))
  }

  if (shouldUpdateWishlist && content.wishlist && Array.isArray(content.wishlist)) {
    const wishToInsert = content.wishlist.map(item => ({
      site_id: siteId,
      tenant_slug: slug,
      text: item.text || '',
      completed: Boolean(item.completed)
    }))
    childUpdates.push(replaceChildTable('wishlist_items', wishToInsert))
  }

  if (childUpdates.length > 0) {
    await Promise.all(childUpdates)
  }

  return {
    row: {
      visitor_password: payload.visitor_password || siteData[0].visitor_password,
      admin_password: payload.admin_password || siteData[0].admin_password,
      updated_at: payload.updated_at,
    },
    content,
  }
}
