import { useLocation } from 'react-router-dom'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { musicAsset } from '../data/musicAsset'
import { getSeedContent, mergeContent, nextItemId } from '../utils/contentMerge'
import { applySiteTheme } from '../utils/theme'
import { useTranslation } from '../utils/i18n'
import ThemeApplier from '../components/ThemeApplier'
import {
  isAudioFile,
  loadSiteContent,
  saveRemoteContent,
  setAdminPasswordForSync,
  uploadAsset,
  deleteAsset,
  verifySitePassword,
  verifyAdminPassword,
} from '../utils/supabaseContent'
import { compressImageToUnder90KB } from '../utils/imageCompressor'
import { compressAudioToUnder4MB } from '../utils/audioCompressor'

const ContentContext = createContext(null)

function getSlugFromCurrentPath() {
  if (typeof window === 'undefined') return ''
  const parts = window.location.pathname.split('/').filter(Boolean)
  if (parts.length === 0) return ''
  if (parts[0] === 'soulove-admin' || parts[0] === 'api' || parts[0] === 'dashboard') return ''
  return parts[0]
}

function createInitialContent() {
  const slug = getSlugFromCurrentPath()
  if (slug) {
    const cached = readCache(slug)
    if (cached) return cached
    const cachedLang = typeof localStorage !== 'undefined' ? localStorage.getItem(`soulove-lang-${slug}`) : null
    if (cachedLang) return getSeedContent(cachedLang)
  }
  return getSeedContent()
}

function resolveMusicSrc(content) {
  if (!content?.music?.src) return ''
  const src = String(content.music.src).trim()
  if (!src) return ''

  if (
    src.startsWith('http') ||
    src.startsWith('/uploads/') ||
    src.startsWith('/api/media') ||
    src.startsWith('/api/storage') ||
    src.startsWith('data:')
  ) {
    return src
  }

  return musicAsset || ''
}

function isSiteClosed(slug) {
  if (!slug || typeof localStorage === 'undefined') return false
  return localStorage.getItem(`soulove-closed-${slug}`) === 'true'
}

function clearSiteClosed(slug) {
  if (!slug || typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(`soulove-closed-${slug}`)
  } catch {}
}

function markSiteClosed(slug) {
  if (!slug) return
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(`soulove-closed-${slug}`, 'true')
      localStorage.removeItem(`soulove-cache-${slug}`)
      localStorage.removeItem(`soulove-lang-${slug}`)
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(`romantic-site-authenticated-${slug}`)
      sessionStorage.removeItem(`romantic-pass-${slug}`)
      sessionStorage.removeItem(`romantic-token-${slug}`)
      sessionStorage.removeItem(`romantic-site-skip-intro`)
    }
  } catch {}
}

// ─── Cache helpers ────────────────────────────────────────────────────────────
function readCache(slug) {
  if (!slug || isSiteClosed(slug)) return null
  try {
    const raw = localStorage.getItem(`soulove-cache-${slug}`)
    return raw ? mergeContent(JSON.parse(raw)) : null
  } catch { return null }
}

function writeCache(slug, data) {
  if (!slug || !data || isSiteClosed(slug)) return
  try { 
    localStorage.setItem(`soulove-cache-${slug}`, JSON.stringify(data))
    if (data.language) {
      localStorage.setItem(`soulove-lang-${slug}`, data.language)
    }
  } catch { /* quota full */ }
}
// ──────────────────────────────────────────────────────────────────────────────

export function ContentProvider({ children }) {
  const [content, setContent] = useState(createInitialContent)
  const [syncStatus, setSyncStatus] = useState('loading')
  const isLoading = syncStatus === 'loading'
  const [syncError, setSyncError] = useState('')

  const { t, code: langCode, isRtl } = useTranslation(content?.language || 'ar')

  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr'
    document.documentElement.lang = langCode
  }, [isRtl, langCode])
  const [musicUploadingIndex, setMusicUploadingIndex] = useState(null)
  const [musicUploadError, setMusicUploadError] = useState(null)
  const contentRef = useRef(content)
  const [persistedContent, setPersistedContent] = useState(content)
  const persistedContentRef = useRef(content)

  const isDirty = useMemo(() => {
    if (!content || !persistedContent) return false
    return JSON.stringify(content) !== JSON.stringify(persistedContent)
  }, [content, persistedContent])

  useEffect(() => {
    contentRef.current = content
  }, [content])

  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  // Keep history synchronized with content updates
  useEffect(() => {
    if (!content) return

    const timer = setTimeout(() => {
      setHistory((prev) => {
        const nextHistory = prev.slice(0, historyIndex + 1)
        if (nextHistory.length > 0 && nextHistory[nextHistory.length - 1] === content) {
          return prev
        }
        const updated = [...nextHistory, content].slice(-30)
        setHistoryIndex(updated.length - 1)
        return updated
      })
    }, 1200)

    return () => clearTimeout(timer)
  }, [content, historyIndex])

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1
      setHistoryIndex(prevIndex)
      setContent(history[prevIndex])
      contentRef.current = history[prevIndex]
    }
  }, [history, historyIndex])

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1
      setHistoryIndex(nextIndex)
      setContent(history[nextIndex])
      contentRef.current = history[nextIndex]
    }
  }, [history, historyIndex])

  const canUndo = historyIndex > 0
  const canRedo = historyIndex < history.length - 1

  const userEditedRef = useRef(false)

  const patchContent = useCallback((updater) => {
    userEditedRef.current = true
    setContent((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      const merged = mergeContent(next)
      contentRef.current = merged
      return merged
    })
    setSyncStatus((status) => (status === 'error' ? 'error' : 'ready'))
  }, [])

  const applyLoadedContent = useCallback((remote, slug) => {
    applySiteTheme(remote.appearance)
    persistedContentRef.current = remote
    setPersistedContent(remote)
    if (!userEditedRef.current) {
      contentRef.current = remote
      setContent(remote)
    }
    setSyncStatus('ready')
    setSyncError('')
    if (slug) writeCache(slug, remote)
  }, [])

  const location = useLocation()

  const getClientSlug = useCallback(() => {
    const parts = location.pathname.split('/').filter(Boolean)
    if (parts.length === 0) return ''
    if (parts[0] === 'soulove-admin' || parts[0] === 'api' || parts[0] === 'dashboard') return ''
    return parts[0]
  }, [location.pathname])

  const [siteNotFound, setSiteNotFound] = useState(() => {
    const slug = getSlugFromCurrentPath()
    return Boolean(slug && isSiteClosed(slug))
  })
  const retryTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current)
        retryTimerRef.current = null
      }
    }
  }, [])

  const loadFromDatabase = useCallback(async (isRetry = false) => {
    const slug = getClientSlug()
    if (!slug) {
      setSiteNotFound(true)
      setSyncStatus('ready')
      return null
    }

    if (!isRetry) {
      setSyncStatus('loading')
      setSyncError('')
    }

    try {
      const remote = await loadSiteContent(slug)
      if (remote && !remote.siteNotFound) {
        clearSiteClosed(slug)
        setSiteNotFound(false)
        if (retryTimerRef.current) {
          clearTimeout(retryTimerRef.current)
          retryTimerRef.current = null
        }
        applyLoadedContent(remote, slug)
      } else if (remote && remote.siteNotFound) {
        markSiteClosed(slug)
        setContent(null)
        setPersistedContent(null)
        setSiteNotFound(true)
        setSyncStatus('ready')
      }
      return remote
    } catch (error) {
      setSyncStatus('error')
      setSyncError(error.message || 'تعذّر تحميل المحتوى')

      // Do NOT set siteNotFound on network or server errors — retry silently in background (10s backoff)
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current)
      retryTimerRef.current = setTimeout(() => {
        loadFromDatabase(true).catch(() => {})
      }, 10000)

      throw error
    }
  }, [applyLoadedContent, getClientSlug])

  useEffect(() => {
    const slug = getClientSlug()
    const parts = location.pathname.split('/').filter(Boolean)
    const isRootAdmin = parts[0] === 'soulove-admin' || parts[0] === 'api'

    setHistory([])
    setHistoryIndex(-1)

    if (!slug || isRootAdmin) {
      setSiteNotFound(false)
      const seed = getSeedContent()
      setContent(seed)
      setPersistedContent(seed)
      setSyncStatus('ready')
      return
    }

    // 🔒 If site is marked closed/deleted, immediately block without showing stale content
    if (isSiteClosed(slug)) {
      setSiteNotFound(true)
      setContent(null)
      setPersistedContent(null)
      setSyncStatus('ready')
      loadFromDatabase(true).catch(() => {})
      return
    }

    setSiteNotFound(false)

    // 1️⃣ Show cached content IMMEDIATELY (zero delay) if valid
    const cached = readCache(slug)
    if (cached) {
      applySiteTheme(cached.appearance)
      contentRef.current = cached
      persistedContentRef.current = cached
      setContent(cached)
      setPersistedContent(cached)
      setSyncStatus('refreshing')
    } else {
      // No cache yet — show seed in the remembered language while fetching
      const cachedLang = typeof localStorage !== 'undefined' ? localStorage.getItem(`soulove-lang-${slug}`) : null
      const seed = getSeedContent(cachedLang || 'ar')
      setContent(seed)
      setPersistedContent(seed)
      setSyncStatus('loading')
    }

    // 2️⃣ Fetch fresh data silently in the background
    loadFromDatabase().catch(() => { })
  }, [location.pathname, loadFromDatabase, getClientSlug])

  // ⚡ Live site heartbeat check — detects if site is deleted/closed while visitor has it open
  useEffect(() => {
    const slug = getClientSlug()
    const parts = location.pathname.split('/').filter(Boolean)
    const isRootAdmin = parts[0] === 'soulove-admin' || parts[0] === 'api'

    if (!slug || isRootAdmin || siteNotFound) return

    const checkStatus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        loadFromDatabase(true).catch(() => {})
      }
    }

    const interval = setInterval(checkStatus, 60000)
    document.addEventListener('visibilitychange', checkStatus)
    window.addEventListener('focus', checkStatus)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', checkStatus)
      window.removeEventListener('focus', checkStatus)
    }
  }, [getClientSlug, location.pathname, siteNotFound, loadFromDatabase])

  // ⚡ Background Image Preloader — Pre-caches all memory & gallery photos instantly (only for real client sites)
  useEffect(() => {
    const slug = getClientSlug()
    const isRootAdmin = location.pathname.startsWith('/soulove-admin') || location.pathname.startsWith('/api')
    if (!content || !slug || isRootAdmin || siteNotFound) return
    const isMediaUrl = (src) =>
      typeof src === 'string' &&
      (src.startsWith('http://') ||
       src.startsWith('https://') ||
       src.startsWith('/storage') ||
       src.startsWith('/api/'))

    const imagesToPreload = [
      ...(content.memories || []).map((m) => m.image || m.url),
      ...(content.galleryItems || []).map((g) => g.image || g.url),
    ].filter((src) => Boolean(src && isMediaUrl(src)))

    imagesToPreload.forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }, [content, getClientSlug, location.pathname, siteNotFound])

  const dirtySectionsRef = useRef(new Set())
  const pendingDeletesRef = useRef([])

  const saveChanges = useCallback(async (password) => {
    const slug = getClientSlug()
    if (!slug) {
      const message = 'معرف الموقع غير موضح في الرابط'
      setSyncError(message)
      throw new Error(message)
    }

    if (!password) {
      const message = 'سجّل خروج ثم ادخل من جديد بكلمة المرور الحالية'
      setSyncError(message)
      throw new Error(message)
    }

    // Prevent saving while a photo is still uploading (blob: temporary preview URL)
    const hasPendingMemBlob = (contentRef.current?.memories || []).some((m) => typeof m?.image === 'string' && m.image.startsWith('blob:'))
    const hasPendingGalBlob = (contentRef.current?.galleryItems || []).some((g) => {
      const u = g?.url || g?.image || ''
      return typeof u === 'string' && u.startsWith('blob:')
    })
    if (hasPendingMemBlob || hasPendingGalBlob) {
      const message = 'في صورة لسه بتتحمّل — استنى ثواني لحد ما الرفع يخلص وبعدين اضغط حفظ.'
      setSyncError(message)
      throw new Error(message)
    }

    if (JSON.stringify(contentRef.current?.memories) !== JSON.stringify(persistedContentRef.current?.memories)) {
      dirtySectionsRef.current.add('memories')
    }
    if (JSON.stringify(contentRef.current?.galleryItems) !== JSON.stringify(persistedContentRef.current?.galleryItems)) {
      dirtySectionsRef.current.add('galleryItems')
    }
    if (JSON.stringify(contentRef.current?.wishlist) !== JSON.stringify(persistedContentRef.current?.wishlist)) {
      dirtySectionsRef.current.add('wishlist')
    }

    const baseContent = contentRef.current
    // Strip any temporary blob: localUrl from music tracks before saving
    const sanitizedMusic = baseContent?.music
      ? {
          ...baseContent.music,
          tracks: Array.isArray(baseContent.music.tracks)
            ? baseContent.music.tracks.map((t) => ({
                ...t,
                localUrl: (t?.localUrl && !String(t.localUrl).startsWith('blob:')) ? t.localUrl : (t?.src || ''),
              }))
            : [],
        }
      : baseContent?.music

    const savedSnapshot = {
      ...baseContent,
      music: sanitizedMusic,
    }

    const snapshot = {
      ...savedSnapshot,
      _dirtySections: Array.from(dirtySectionsRef.current),
    }
    setSyncStatus('saving')
    setSyncError('')

    try {
      await saveRemoteContent(snapshot, password, slug)
      persistedContentRef.current = savedSnapshot
      setPersistedContent(savedSnapshot)
      userEditedRef.current = contentRef.current !== baseContent
      dirtySectionsRef.current.clear()
      if (slug) writeCache(slug, savedSnapshot)

      // Execute deferred physical media deletions ONLY after DB save succeeds
      const toDelete = pendingDeletesRef.current.splice(0, pendingDeletesRef.current.length)
      toDelete.forEach((assetUrl) => {
        // Only delete if no longer referenced in savedSnapshot
        const serialized = JSON.stringify(savedSnapshot)
        if (assetUrl && !serialized.includes(assetUrl)) {
          deleteAsset(assetUrl, slug).catch(() => {})
        }
      })

      let nextLoginPassword = null
      if (snapshot.adminPassword) {
        if (snapshot.adminPassword !== password) {
          nextLoginPassword = snapshot.adminPassword
        }
      } else if (snapshot.password) {
        if (snapshot.password !== password) {
          nextLoginPassword = snapshot.password
        }
      }

      if (nextLoginPassword) {
        setAdminPasswordForSync(nextLoginPassword, slug)
      }

      setSyncStatus('ready')
      return { nextLoginPassword }
    } catch (error) {
      setSyncStatus('error')
      if (error.message === 'invalid_password') {
        const message =
          'جلسة الدخول قديمة أو كلمة المرور اتغيّرت — سجّل خروج وادخل بالكلمة الحالية في قاعدة البيانات'
        setSyncError(message)
        throw Object.assign(new Error(message), { code: 'invalid_password' })
      }
      setSyncError(error.message || 'فشل الحفظ على الخادم')
      throw error
    }
  }, [getClientSlug])

  const verifyPassword = useCallback(async (password) => {
    const clean = String(password || '').trim()
    if (!clean) return false

    // ⚡ 1. Ultra-fast local validation if site content is already loaded in memory (0ms delay)
    const expectedSite = (persistedContentRef.current?.password || contentRef.current?.password || '').trim()
    const expectedAdmin = (persistedContentRef.current?.adminPassword || contentRef.current?.adminPassword || '').trim()

    if (expectedSite && clean === expectedSite) {
      return true
    }
    if (expectedAdmin && clean === expectedAdmin) {
      return true
    }

    // ⚡ 2. Server fallback verification
    const slug = getClientSlug()
    if (slug) {
      const serverValid = await verifySitePassword(clean, slug)
      if (serverValid) return true
    }

    const fallbackExpected = (expectedSite || expectedAdmin || 'soulove').trim()
    return clean === fallbackExpected
  }, [getClientSlug])

  const verifyAdminPasswordFn = useCallback(async (password) => {
    const clean = String(password || '').trim()
    if (!clean) return false

    const slug = getClientSlug()
    if (!slug) return false

    return await verifyAdminPassword(clean, slug)
  }, [getClientSlug])

  const updateField = useCallback(
    (section, field, value) => {
      patchContent((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [field]: value,
        },
      }))
    },
    [patchContent],
  )

  const updateNestedField = useCallback(
    (section, nested, field, value) => {
      patchContent((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          [nested]: {
            ...prev[section][nested],
            [field]: value,
          },
        },
      }))
    },
    [patchContent],
  )

  const updateRoot = useCallback(
    (field, value) => {
      patchContent((prev) => {
        if (typeof field === 'function') {
          return field(prev)
        }
        return { ...prev, [field]: value }
      })
    },
    [patchContent],
  )

  const addCountdown = useCallback(() => {
    patchContent((prev) => {
      const copy = [...(prev?.countdowns || [])]
      const id = `cnt-${Date.now()}`
      copy.push({
        id,
        title: 'مناسبة جديدة 🎂',
        date: new Date().toISOString().split('T')[0],
        time: '00:00',
        description: 'كل ثانية بتمر بتقربنا أكتر للمناسبة الحلوة دي 💖',
      })
      return { ...prev, countdowns: copy }
    })
  }, [patchContent])

  const updateCountdown = useCallback((index, field, val) => {
    patchContent((prev) => {
      const copy = [...(prev?.countdowns || [])]
      if (!copy[index]) return prev
      copy[index] = { ...copy[index], [field]: val }
      return { ...prev, countdowns: copy }
    })
  }, [patchContent])

  const removeCountdown = useCallback((index) => {
    patchContent((prev) => {
      const copy = (prev?.countdowns || []).filter((_, i) => i !== index)
      return { ...prev, countdowns: copy }
    })
  }, [patchContent])

  const reorderCountdowns = useCallback((newCountdowns) => {
    patchContent((prev) => ({
      ...prev,
      countdowns: newCountdowns,
    }))
  }, [patchContent])

  const updateDate = useCallback(
    (field, value) => {
      patchContent((prev) => ({
        ...prev,
        dates: { ...prev.dates, [field]: value },
      }))
    },
    [patchContent],
  )

  const updateMemory = useCallback(
    (id, patch) => {
      dirtySectionsRef.current.add('memories')
      patchContent((prev) => ({
        ...prev,
        memories: (prev.memories ?? []).map((memory) =>
          String(memory.id) === String(id) ? { ...memory, ...patch } : memory,
        ),
      }))
    },
    [patchContent],
  )

  const addMemory = useCallback(() => {
    dirtySectionsRef.current.add('memories')
    patchContent((prev) => {
      const currentList = prev.memories ?? []
      const id = nextItemId(currentList)
      return {
        ...prev,
        memories: [...currentList, { id, image: '', date: '', text: '' }],
      }
    })
  }, [patchContent])

  const removeMemory = useCallback(
    (id) => {
      dirtySectionsRef.current.add('memories')
      const target = (contentRef.current?.memories ?? []).find((m) => String(m.id) === String(id))
      if (target?.image && !target.image.startsWith('blob:')) {
        pendingDeletesRef.current.push(target.image)
      }
      patchContent((prev) => ({
        ...prev,
        memories: (prev.memories ?? []).filter((memory) => String(memory.id) !== String(id)),
      }))
    },
    [patchContent],
  )

  const reorderMemories = useCallback(
    (newMemories) => {
      dirtySectionsRef.current.add('memories')
      patchContent((prev) => ({
        ...prev,
        memories: newMemories,
      }))
    },
    [patchContent],
  )

  const updateGalleryItem = useCallback(
    (id, patch) => {
      dirtySectionsRef.current.add('galleryItems')
      patchContent((prev) => ({
        ...prev,
        galleryItems: (prev.galleryItems ?? []).map((item) =>
          String(item.id) === String(id) ? { ...item, ...patch } : item,
        ),
      }))
    },
    [patchContent],
  )

  const addGalleryItem = useCallback(() => {
    dirtySectionsRef.current.add('galleryItems')
    patchContent((prev) => {
      const currentList = prev.galleryItems ?? []
      const id = nextItemId(currentList)
      return {
        ...prev,
        galleryItems: [
          ...currentList,
          { id, image: '', date: '', text: '' },
        ],
      }
    })
  }, [patchContent])

  const removeGalleryItem = useCallback(
    (id) => {
      dirtySectionsRef.current.add('galleryItems')
      const target = (contentRef.current?.galleryItems ?? []).find((item) => String(item.id) === String(id))
      const imageUrl = target?.url || target?.image
      if (imageUrl && !imageUrl.startsWith('blob:')) {
        pendingDeletesRef.current.push(imageUrl)
      }
      patchContent((prev) => ({
        ...prev,
        galleryItems: (prev.galleryItems ?? []).filter((item) => String(item.id) !== String(id)),
      }))
    },
    [patchContent],
  )

  const reorderGalleryItems = useCallback(
    (newItems) => {
      dirtySectionsRef.current.add('galleryItems')
      patchContent((prev) => ({
        ...prev,
        galleryItems: newItems,
      }))
    },
    [patchContent],
  )

  const updateWishlistItem = useCallback(
    (id, patch) => {
      dirtySectionsRef.current.add('wishlist')
      patchContent((prev) => ({
        ...prev,
        wishlist: (prev.wishlist ?? []).map((item) =>
          String(item.id) === String(id) ? { ...item, ...patch } : item,
        ),
      }))
    },
    [patchContent],
  )

  const addWishlistItem = useCallback((text = '') => {
    dirtySectionsRef.current.add('wishlist')
    patchContent((prev) => {
      const currentList = prev.wishlist ?? []
      const id = nextItemId(currentList)
      return {
        ...prev,
        wishlist: [
          ...currentList,
          { id, text: typeof text === 'string' ? text : '', completed: false },
        ],
      }
    })
  }, [patchContent])

  const removeWishlistItem = useCallback(
    (id) => {
      dirtySectionsRef.current.add('wishlist')
      patchContent((prev) => ({
        ...prev,
        wishlist: (prev.wishlist ?? []).filter((item) => String(item.id) !== String(id)),
      }))
    },
    [patchContent],
  )

  const reorderWishlist = useCallback(
    (newWishlist) => {
      dirtySectionsRef.current.add('wishlist')
      patchContent((prev) => ({
        ...prev,
        wishlist: newWishlist,
      }))
    },
    [patchContent],
  )

  const toggleWishlistItem = useCallback(
    (id) => {
      dirtySectionsRef.current.add('wishlist')
      patchContent((prev) => ({
        ...prev,
        wishlist: (prev.wishlist ?? []).map((item) =>
          String(item.id) === String(id) ? { ...item, completed: !item.completed } : item,
        ),
      }))
    },
    [patchContent],
  )


  const uploadMemoryImage = useCallback(
    async (id, file) => {
      dirtySectionsRef.current.add('memories')
      const slug = getClientSlug()
      const compressedFile = await compressImageToUnder90KB(file)
      let localPreview = ''
      try {
        if (compressedFile && typeof URL !== 'undefined' && URL.createObjectURL) {
          localPreview = URL.createObjectURL(compressedFile)
        }
      } catch {}

      if (localPreview) {
        patchContent((prev) => ({
          ...prev,
          memories: prev.memories.map((memory) =>
            String(memory.id) === String(id) ? { ...memory, image: localPreview } : memory,
          ),
        }))
      }

      const image = await uploadAsset(compressedFile, 'memories', slug)
      if (localPreview) {
        try { URL.revokeObjectURL(localPreview) } catch {}
      }
      patchContent((prev) => ({
        ...prev,
        memories: prev.memories.map((memory) =>
          String(memory.id) === String(id) ? { ...memory, image } : memory,
        ),
      }))
      return image
    },
    [patchContent, getClientSlug],
  )

  const uploadGalleryImage = useCallback(
    async (id, file) => {
      dirtySectionsRef.current.add('galleryItems')
      const slug = getClientSlug()
      const compressedFile = await compressImageToUnder90KB(file)
      let localPreview = ''
      try {
        if (compressedFile && typeof URL !== 'undefined' && URL.createObjectURL) {
          localPreview = URL.createObjectURL(compressedFile)
        }
      } catch {}

      if (localPreview) {
        patchContent((prev) => ({
          ...prev,
          galleryItems: (prev.galleryItems ?? []).map((item) =>
            String(item.id) === String(id) ? { ...item, image: localPreview, url: localPreview } : item,
          ),
        }))
      }

      const image = await uploadAsset(compressedFile, 'gallery', slug)
      if (localPreview) {
        try { URL.revokeObjectURL(localPreview) } catch {}
      }
      patchContent((prev) => ({
        ...prev,
        galleryItems: (prev.galleryItems ?? []).map((item) =>
          String(item.id) === String(id) ? { ...item, image, url: image } : item,
        ),
      }))
      return image
    },
    [patchContent, getClientSlug],
  )

  const getInitialTracks = useCallback((musicObj) => {
    const tracks = musicObj?.tracks || []
    if (tracks.length > 0) return [...tracks]
    if (musicObj?.src) {
      return [{
        id: 'default',
        title: musicObj.title || 'أغنيتنا',
        fileName: musicObj.fileName || 'romantic.mp3',
        src: musicObj.src,
      }]
    }
    return [{
      id: 'track-1',
      title: 'أغنية 1',
      fileName: '',
      src: '',
    }]
  }, [])

  const addMusicTrack = useCallback((options = {}) => {
    patchContent((prev) => {
      const currentTracks = getInitialTracks(prev.music)
      if (currentTracks.length >= 7) return prev
      const isVoice = Boolean(options?.isVoice)
      const newTrack = {
        id: `track-${Date.now()}`,
        title: isVoice ? 'رسالة بصوتي 🎙️' : `أغنية ${currentTracks.length + 1}`,
        fileName: '',
        src: '',
        isVoice,
      }
      return {
        ...prev,
        music: {
          ...prev.music,
          tracks: [...currentTracks, newTrack],
        },
      }
    })
  }, [patchContent, getInitialTracks])

  const uploadMusic = useCallback(
    async (file, index = 0, durationSeconds = 0) => {
      // Reset mode: clear the track src to allow re-recording/re-uploading
      if (!file) {
        patchContent((prev) => {
          const tracks = [...getInitialTracks(prev.music)]
          if (tracks[index]) {
            tracks[index] = {
              ...tracks[index],
              src: '',
              fileName: '',
              sizeBytes: 0,
            }
          }
          const firstActiveTrack = tracks.find((t) => t.src)
          return {
            ...prev,
            music: {
              ...prev.music,
              src: firstActiveTrack ? firstActiveTrack.src : '',
              fileName: firstActiveTrack ? firstActiveTrack.fileName : '',
              title: firstActiveTrack ? firstActiveTrack.title : prev.music?.title || '',
              tracks,
            },
          }
        })
        return ''
      }

      const SINGLE_MAX_SIZE = 9 * 1024 * 1024 // 9 MB
      const TOTAL_MAX_SIZE = 40 * 1024 * 1024 // 40 MB

      if (file.size > SINGLE_MAX_SIZE) {
        const message = 'حجم ملف الأغنية يفضل ألا يتجاوز 9 ميجابايت'
        setMusicUploadError({ index, message })
        throw new Error(message)
      }

      // Check total size limit (40MB across all 7 tracks)
      const currentTracks = getInitialTracks(contentRef.current?.music)
      let totalOtherSize = 0
      currentTracks.forEach((tr, idx) => {
        if (idx !== index && tr.sizeBytes) {
          totalOtherSize += tr.sizeBytes
        }
      })

      const remainingBudget = TOTAL_MAX_SIZE - totalOtherSize
      if (file.size > remainingBudget) {
        const remainingMB = Math.max(0, (remainingBudget / (1024 * 1024))).toFixed(1)
        const message = `مجموع الأغاني يتجاوز المسموح (المتبقي لك ${remainingMB} ميجابايت من أصل 40 MB إجمالاً)`
        setMusicUploadError({ index, message })
        throw new Error(message)
      }

      if (!isAudioFile(file)) {
        const message = 'الملف لازم يكون صوت (mp3, m4a, wav, ogg, flac...)'
        setMusicUploadError({ index, message })
        throw new Error(message)
      }

      setMusicUploadingIndex(index)
      setMusicUploadError(null)

      try {
        const slug = getClientSlug()
        const uploadFile = await compressAudioToUnder4MB(file)
        const url = await uploadAsset(uploadFile, 'music', slug)
        patchContent((prev) => {
          const tracks = getInitialTracks(prev.music)
          const reportedDuration = durationSeconds || file.durationSeconds || 0
          tracks[index] = {
            ...tracks[index],
            title: tracks[index]?.title || file.name?.split('.').slice(0, -1).join('.') || `أغنية ${index + 1}`,
            fileName: file.name || 'مقطع صوتي',
            src: url,
            localUrl: url,
            sizeBytes: file.size,
            ...(reportedDuration ? { duration: reportedDuration } : {}),
          }

          const firstActiveTrack = tracks.find((t) => t.src)
          return {
            ...prev,
            music: {
              ...prev.music,
              src: firstActiveTrack ? firstActiveTrack.src : '',
              fileName: firstActiveTrack ? firstActiveTrack.fileName : '',
              title: firstActiveTrack ? firstActiveTrack.title : '',
              tracks,
            },
          }
        })
        return url
      } catch (error) {
        const message = error.message || 'فشل رفع الأغنية'
        setMusicUploadError({ index, message })
        throw new Error(message)
      } finally {
        setMusicUploadingIndex(null)
      }
    },
    [patchContent, getInitialTracks, getClientSlug],
  )

  const removeMusic = useCallback(
    (index = 0) => {
      const currentTracks = getInitialTracks(contentRef.current?.music)
      const targetTrack = currentTracks[index]
      if (targetTrack?.src && !targetTrack.src.startsWith('blob:')) {
        pendingDeletesRef.current.push(targetTrack.src)
      }
      patchContent((prev) => {
        const tracksList = getInitialTracks(prev.music)
        const updated = tracksList.filter((_, idx) => idx !== index)
        const firstActiveTrack = updated.find((t) => t.src)
        return {
          ...prev,
          music: {
            ...prev.music,
            src: firstActiveTrack ? firstActiveTrack.src : '',
            fileName: firstActiveTrack ? firstActiveTrack.fileName : '',
            title: firstActiveTrack ? firstActiveTrack.title : '',
            tracks: updated.length > 0 ? updated : [{ id: 'track-1', title: 'أغنية 1', fileName: '', src: '' }],
          },
        }
      })
    },
    [patchContent, getInitialTracks],
  )

  const updateMusicTrackTitle = useCallback(
    (index, title) => {
      patchContent((prev) => {
        const currentTracks = getInitialTracks(prev.music)
        currentTracks[index] = {
          ...currentTracks[index],
          title,
        }

        const firstActiveTrack = currentTracks.find((t) => t.src)
        return {
          ...prev,
          music: {
            ...prev.music,
            title: firstActiveTrack ? firstActiveTrack.title : (index === 0 ? title : (prev.music?.title || title)),
            tracks: currentTracks,
          },
        }
      })
    },
    [patchContent, getInitialTracks],
  )

  const reorderMusicTracks = useCallback(
    (newTracks) => {
      patchContent((prev) => {
        const firstActiveTrack = newTracks.find((t) => t.src)
        return {
          ...prev,
          music: {
            ...prev.music,
            src: firstActiveTrack ? firstActiveTrack.src : '',
            fileName: firstActiveTrack ? firstActiveTrack.fileName : '',
            title: firstActiveTrack ? firstActiveTrack.title : (newTracks[0]?.title || prev.music?.title || ''),
            tracks: newTracks,
          },
        }
      })
    },
    [patchContent],
  )

  const musicSrc = resolveMusicSrc(content)

  const value = useMemo(
    () => ({
      content,
      musicSrc,
      isLoading,
      siteNotFound,
      isDirty,
      syncStatus,
      syncError,
      musicUploadingIndex,
      musicUploadError,
      verifyPassword,
      verifyAdminPassword: verifyAdminPasswordFn,
      updateField,
      updateNestedField,
      updateRoot,
      updateDate,
      updateMemory,
      addMemory,
      removeMemory,
      reorderMemories,
      updateGalleryItem,
      addGalleryItem,
      removeGalleryItem,
      reorderGalleryItems,
      updateWishlistItem,
      addWishlistItem,
      removeWishlistItem,
      toggleWishlistItem,
      reorderWishlist,
      uploadMemoryImage,
      uploadGalleryImage,
      addCountdown,
      updateCountdown,
      removeCountdown,
      reorderCountdowns,
      addMusicTrack,
      uploadMusic,
      removeMusic,
      updateMusicTrackTitle,
      reorderMusicTracks,
      saveChanges,
      loadFromDatabase,
      undo,
      redo,
      canUndo,
      canRedo,
      getClientSlug,
      t,
      langCode,
      isRtl,
    }),
    [
      content,
      musicSrc,
      isLoading,
      isDirty,
      syncStatus,
      syncError,
      musicUploadingIndex,
      musicUploadError,
      siteNotFound,
      verifyPassword,
      verifyAdminPasswordFn,
      updateField,
      updateNestedField,
      updateRoot,
      addCountdown,
      updateCountdown,
      removeCountdown,
      reorderCountdowns,
      updateDate,
      updateMemory,
      addMemory,
      removeMemory,
      reorderMemories,
      updateGalleryItem,
      addGalleryItem,
      removeGalleryItem,
      reorderGalleryItems,
      updateWishlistItem,
      addWishlistItem,
      removeWishlistItem,
      toggleWishlistItem,
      reorderWishlist,
      uploadMemoryImage,
      uploadGalleryImage,
      addMusicTrack,
      uploadMusic,
      removeMusic,
      updateMusicTrackTitle,
      reorderMusicTracks,
      saveChanges,
      loadFromDatabase,
      undo,
      redo,
      canUndo,
      canRedo,
      getClientSlug,
      t,
      langCode,
      isRtl,
    ],
  )

  return (
    <ContentContext.Provider value={value}>
      <ThemeApplier appearance={content?.appearance} />
      {children}
    </ContentContext.Provider>
  )
}

export function useContent() {
  const context = useContext(ContentContext)
  if (!context) {
    return {
      content: null,
      siteNotFound: true,
      isLoading: false,
      syncStatus: 'ready',
      t: {},
      langCode: 'ar',
      isRtl: true,
      getClientSlug: () => '',
    }
  }
  return context
}
