import { useEffect, useState, useMemo, useRef } from 'react'
import { motion, Reorder, useDragControls } from 'framer-motion'
import {
  Calendar,
  ExternalLink,
  Heart,
  Image,
  KeyRound,
  LogOut,
  Music2,
  Plus,
  Undo,
  Redo,
  Save,
  Sparkles,
  Trash2,
  QrCode,
  Mic,
  Clock,
  GripVertical,
  Check,
  PartyPopper,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import FeedbackModal from '../components/FeedbackModal'
import NewYearGreeting from '../components/NewYearGreeting'
import NewYearVideoIntro from '../components/NewYearVideoIntro'
import NewYearSticker from '../components/NewYearStickers'
import {
  DEFAULT_NEW_YEAR,
  NEW_YEAR_INTRO_VIDEOS,
  NEW_YEAR_PRESETS,
  NEW_YEAR_STICKERS,
  getIntroVideoSrc,
  normalizeNewYear,
} from '../data/newYearDefaults'
import QRCodeModal from '../components/dashboard/QRCodeModal'
import VoiceRecorder from '../components/dashboard/VoiceRecorder'
import PWAInstallBanner from '../components/dashboard/PWAInstallBanner'
import NotFound from './NotFound'
import MemoryEditor from '../components/dashboard/MemoryEditor'
import {
  DateInput,
  TimeInput,
  Field,
  PasswordInput,
  Section,
  TextArea,
  TextInput,
} from '../components/dashboard/DashboardFields'
import { useContent } from '../context/ContentContext'
import { useAdminAuth, grantVisitorPreviewAccess } from '../hooks/useAuth'
import { formatSiteDisplayName } from '../utils/formatSiteName'

const TABS = [
  { id: 'general', label: 'عام', icon: KeyRound },
  { id: 'newyear', label: 'رأس السنة 2027', icon: PartyPopper },
  { id: 'music', label: 'الموسيقى', icon: Music2 },
  { id: 'login', label: 'صفحة الدخول', icon: Heart },
  { id: 'welcome', label: 'الترحيب', icon: Sparkles },
  { id: 'story', label: 'القصة', icon: Calendar },
  { id: 'memories', label: 'ذكريات القصة', icon: Calendar },
  { id: 'gallery', label: 'المعرض', icon: Image },
  { id: 'wishlist', label: 'قائمة الأمنيات', icon: Sparkles },
  { id: 'countdowns', label: 'العدادات التنازلية', icon: Clock },
  { id: 'final', label: 'الصفحة الأخيرة', icon: Heart },
]

function AdminLoginForm({ onLogin }) {
  const { content, isLoading, verifyAdminPassword, getClientSlug, t } = useContent()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (isLoading || submitting) return

    setSubmitting(true)
    setError('')

    try {
      const isValid = await verifyAdminPassword(password)
      if (!isValid) {
        setError(t.adminLoginErrorInvalid || 'كلمة المرور غير صحيحة')
        return
      }

      await onLogin(password)
    } catch {
      setError(t.adminLoginErrorFailed || 'تعذّر التحقق — حاول مرة أخرى')
    } finally {
      setSubmitting(false)
    }
  }

  const slug = getClientSlug()
  const visitorPath = slug ? `/${slug}` : '/'

  return (
    <div className="min-h-dvh overflow-x-hidden">
      <main className="flex min-h-dvh items-center justify-center px-5 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border border-rose-100 bg-white/90 p-8 shadow-xl"
        >
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50">
              <KeyRound className="text-rose-400" size={22} />
            </div>
            <h1 className="font-display text-2xl font-bold text-rose-900">
              {content?.siteName || t.adminLoginTitle || 'لوحة التحكم'}
            </h1>
            <p className="mt-2 text-sm text-rose-500">
              {t.adminLoginSubtitle || 'لوحة التحكم — أدخل كلمة المرور لإدارة المحتوى'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label={t.adminLoginPassword || 'كلمة المرور'}>
              <PasswordInput
                value={password}
                onChange={(v) => {
                  setPassword(v)
                  setError('')
                }}
                placeholder={t.adminLoginPlaceholder || 'أدخل كلمة المرور'}
              />
            </Field>
            {error ? (
              <p className="text-center text-sm text-rose-500">{error}</p>
            ) : null}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-rose-400 to-pink-400 py-3 text-sm font-semibold text-white shadow-md disabled:opacity-70 cursor-pointer"
            >
              {submitting ? (t.adminLoginVerifying || 'جاري التحقق...') : (t.adminLoginButton || 'دخول')}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-rose-400">
            <Link to={visitorPath} className="underline hover:text-rose-600">
              {t.backToVisitor || 'الذهاب لصفحة الزائر'}
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  )
}

function ReorderableMusicTrack({
  track,
  idx,
  trackKey,
  currentMode,
  content,
  t,
  removeMusic,
  updateMusicTrackTitle,
  uploadMusic,
  musicUploadError,
  musicUploadingIndex,
  setTrackModes,
}) {
  const dragControls = useDragControls()

  return (
    <Reorder.Item
      value={track}
      dragListener={false}
      dragControls={dragControls}
      className="rounded-2xl border border-rose-100 bg-rose-50/20 p-4 space-y-3 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="flex items-center gap-2 cursor-grab active:cursor-grabbing select-none py-1 px-2 -mx-2 rounded-xl transition hover:bg-rose-100/60"
          style={{ touchAction: 'none' }}
        >
          <GripVertical size={16} className="text-rose-400" />
          <span className="text-xs font-semibold text-rose-500">
            {currentMode === 'voice'
              ? (content.language === 'en' || content.language === 'en-GB' ? `Voice Message #${idx + 1}` : content.language === 'es' ? `Mensaje de voz #${idx + 1}` : `رسالة صوتية رقم ${idx + 1}`)
              : (content.language === 'en' || content.language === 'en-GB' ? `Track #${idx + 1}` : content.language === 'es' ? `Canción #${idx + 1}` : `الأغنية رقم ${idx + 1}`)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => removeMusic(idx)}
          className="text-xs text-rose-500 hover:text-rose-700 flex items-center gap-1 font-semibold cursor-pointer"
          title={t.deleteBtn}
        >
          <Trash2 size={12} />
          {t.deleteBtn || 'حذف'}
        </button>
      </div>

      <Field label={content.language === 'es' ? 'Título de la canción / Audio' : content.language === 'en' || content.language === 'en-GB' ? 'Song / Audio Title' : 'عنوان الأغنية / الصوت'}>
        <TextInput
          value={track.title ?? ''}
          onChange={(v) => {
            updateMusicTrackTitle(idx, v)
          }}
          placeholder={content.language === 'en' || content.language === 'en-GB' ? 'Track title or voice message...' : content.language === 'es' ? 'Nombre de canción o mensaje de voz...' : 'اسم الأغنية أو الرسالة الصوتية...'}
        />
      </Field>

      {track.src ? (
        <div className="space-y-2">
          <p className="text-xs text-rose-400 truncate">
            {content.language === 'es' ? 'Archivo:' : content.language === 'en' || content.language === 'en-GB' ? 'File:' : 'الملف:'} {track.fileName || (content.language === 'es' ? 'Archivo de audio' : content.language === 'en' || content.language === 'en-GB' ? 'Audio file' : 'ملف صوتي')}
          </p>
          {(() => {
            const audioSrc = (track.localUrl && !String(track.localUrl).startsWith('blob:')) ? track.localUrl : track.src
            return (
              <audio
                controls
                preload="auto"
                src={audioSrc}
                className="w-full h-8"
                key={audioSrc}
                onError={(e) => {
                  const el = e.currentTarget
                  if (!el.dataset.retried && track.src) {
                    el.dataset.retried = 'true'
                    setTimeout(() => {
                      el.src = track.src + (track.src.includes('?') ? '&' : '?') + 't=' + Date.now()
                      el.load()
                    }, 1000)
                  }
                }}
              />
            )
          })()}
          <button
            type="button"
            onClick={() => {
              updateMusicTrackTitle(idx, track.title)
              uploadMusic(null, idx).catch(() => {})
            }}
            className="text-[11px] font-semibold text-rose-500 hover:text-rose-700 underline cursor-pointer"
          >
            {content.language === 'es' ? 'Cambiar o volver a subir audio' : content.language === 'en' || content.language === 'en-GB' ? 'Change or re-upload audio' : 'تغيير أو إعادة رفع الصوت'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {musicUploadError?.index === idx && musicUploadError?.message ? (
            <p className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
              {musicUploadError.message}
            </p>
          ) : null}

          {currentMode === 'voice' ? (
            <>
              <VoiceRecorder
                isUploading={musicUploadingIndex === idx}
                onRecordingComplete={(recordedFile, recordedDuration) => {
                  uploadMusic(recordedFile, idx, recordedDuration).catch(() => {})
                }}
              />

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setTrackModes((prev) => ({ ...prev, [trackKey]: 'file' }))}
                  className="text-[11px] font-semibold text-rose-500 hover:text-rose-700 underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Music2 size={12} />
                  {content.language === 'es' ? 'Cambiar a subir archivo de audio desde el dispositivo 📁' : content.language === 'en' || content.language === 'en-GB' ? 'Switch to uploading an audio file from your device 📁' : 'التبديل إلى رفع ملف صوتي جاهز من الجهاز 📁'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
                musicUploadingIndex === idx
                  ? 'border-rose-400 bg-rose-50/70'
                  : 'border-rose-200 bg-white hover:border-rose-300 hover:bg-rose-50/50'
              }`}>
                {musicUploadingIndex === idx ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-3">
                    <div className="relative flex items-center justify-center">
                      <div className="absolute h-10 w-10 rounded-full bg-rose-400/20 animate-ping" />
                      <div className="h-10 w-10 rounded-full border-4 border-rose-100 border-t-rose-500 animate-spin" />
                    </div>
                    <span className="text-xs font-bold text-rose-800 animate-pulse">
                      {content.language === 'es'
                        ? 'Subiendo archivo de audio... Por favor espere ⏳'
                        : content.language === 'en' || content.language === 'en-GB'
                          ? 'Uploading audio file... Please wait ⏳'
                          : 'جاري رفع وتحميل ملف الموسيقى الآن... يرجى الانتظار ⏳'}
                    </span>
                    <span className="text-[10px] text-rose-400 font-semibold animate-pulse">
                      {content.language === 'es'
                        ? 'Por favor, no cierres esta pestaña hasta finalizar.'
                        : content.language === 'en' || content.language === 'en-GB'
                          ? 'Please do not close this tab until finished.'
                          : 'من فضلك لا تغلق الصفحة حتى يكتمل التحميل.'}
                    </span>
                  </div>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center justify-center gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 shadow-inner">
                      <Music2 size={22} />
                    </div>
                    <span className="text-xs font-bold text-rose-900">
                      {content.language === 'es' ? 'Elige un archivo de canción desde tu dispositivo 📁' : content.language === 'en' || content.language === 'en-GB' ? 'Choose an audio file from your device 📁' : 'اختر ملف أغنية جاهز من جهازك 📁'}
                    </span>
                    <span className="text-[11px] text-rose-400 font-medium">
                      {content.language === 'es' ? 'Soporta formatos MP3, M4A, WAV, AAC y otros' : content.language === 'en' || content.language === 'en-GB' ? 'Supports MP3, M4A, WAV, AAC and others' : 'يدعم صيغ MP3, M4A, WAV, AAC وغيرهم'}
                    </span>
                    <input
                      type="file"
                      accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.webm,.opus,.mpeg,.mpga"
                      className="hidden"
                      disabled={musicUploadingIndex !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          uploadMusic(file, idx).catch(() => {})
                        }
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
              </div>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setTrackModes((prev) => ({ ...prev, [trackKey]: 'voice' }))}
                  className="text-[11px] font-semibold text-rose-500 hover:text-rose-700 underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Mic size={12} />
                  {content.language === 'es' ? 'Cambiar a grabar tu voz en vivo 🎙️' : content.language === 'en' || content.language === 'en-GB' ? 'Switch to recording your live voice 🎙️' : 'التبديل إلى تسجيل صوتك المباشر 🎙️'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </Reorder.Item>
  )
}

function ReorderableMemoryItem({
  memory,
  index,
  itemLabel,
  imageHint,
  onChange,
  onImageUpload,
  onImageRemove,
  onRemove,
  canRemove,
}) {
  const dragControls = useDragControls()

  return (
    <Reorder.Item
      value={memory}
      dragListener={false}
      dragControls={dragControls}
    >
      <MemoryEditor
        memory={memory}
        index={index}
        showDragHandle={true}
        dragControls={dragControls}
        itemLabel={itemLabel}
        imageHint={imageHint}
        onChange={onChange}
        onImageUpload={onImageUpload}
        onImageRemove={onImageRemove}
        onRemove={onRemove}
        canRemove={canRemove}
      />
    </Reorder.Item>
  )
}

function ReorderableCountdownItem({
  timer,
  idx,
  content,
  removeCountdown,
  updateCountdown,
}) {
  const dragControls = useDragControls()

  return (
    <Reorder.Item
      value={timer}
      dragListener={false}
      dragControls={dragControls}
      className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 shadow-sm space-y-3"
    >
      <div className="flex items-center justify-between border-b border-rose-100/60 pb-2">
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="flex items-center gap-2 cursor-grab active:cursor-grabbing select-none py-1 px-2 -mx-2 rounded-xl transition hover:bg-rose-100/60"
          style={{ touchAction: 'none' }}
        >
          <GripVertical size={16} className="text-rose-400" />
          <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
            <Clock size={14} className="text-rose-500" />
            {content.language === 'es' ? 'Contador' : content.language === 'en' || content.language === 'en-GB' ? 'Countdown' : 'عداد'} #{idx + 1}
          </span>
        </div>
        <button
          type="button"
          onClick={() => removeCountdown(idx)}
          className="text-xs text-rose-500 hover:text-rose-700 font-semibold flex items-center gap-1 cursor-pointer"
        >
          <Trash2 size={13} />
          {content.language === 'es' ? 'Eliminar contador' : content.language === 'en' || content.language === 'en-GB' ? 'Delete countdown' : 'حذف العداد'}
        </button>
      </div>

      <Field label={content.language === 'es' ? 'Título del evento' : content.language === 'en' || content.language === 'en-GB' ? 'Event Title' : 'عنوان المناسبة'}>
        <TextInput
          value={timer.title || ''}
          onChange={(v) => updateCountdown(idx, 'title', v)}
          placeholder={content.language === 'es' ? 'Ej: Tu cumpleaños 🎂' : content.language === 'en' || content.language === 'en-GB' ? 'e.g. Your birthday 🎂' : 'مثال: عيد ميلادك 🎂'}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={content.language === 'es' ? 'Fecha del evento' : content.language === 'en' || content.language === 'en-GB' ? 'Event Date' : 'تاريخ المناسبة'}>
          <DateInput
            value={timer.date || ''}
            onChange={(v) => updateCountdown(idx, 'date', v)}
          />
        </Field>

        <Field label={content.language === 'es' ? 'Hora del evento' : content.language === 'en' || content.language === 'en-GB' ? 'Event Time' : 'وقت المناسبة'}>
          <TimeInput
            value={timer.time || '00:00'}
            onChange={(v) => updateCountdown(idx, 'time', v)}
          />
        </Field>
      </div>

      <Field label={content.language === 'es' ? 'Descripción o mensaje del evento' : content.language === 'en' || content.language === 'en-GB' ? 'Event Description or Message' : 'وصف أو رسالة المناسبة'}>
        <TextArea
          value={timer.description || ''}
          onChange={(v) => updateCountdown(idx, 'description', v)}
          rows={2}
          placeholder={content.language === 'es' ? 'Un mensaje que se muestra con el contador' : content.language === 'en' || content.language === 'en-GB' ? 'A message displayed with the countdown' : 'رسالة تظهر مع العداد التنازلي'}
        />
      </Field>
    </Reorder.Item>
  )
}

function ReorderableWishlistItem({
  item,
  index,
  content,
  t,
  removeWishlistItem,
  updateWishlistItem,
}) {
  const dragControls = useDragControls()

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={dragControls}
      className="rounded-2xl border border-rose-100 bg-rose-50/20 p-4 space-y-3 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="flex items-center gap-2 cursor-grab active:cursor-grabbing select-none py-1 px-2 -mx-2 rounded-xl transition hover:bg-rose-100/60"
          style={{ touchAction: 'none' }}
        >
          <GripVertical size={16} className="text-rose-400" />
          <span className="text-xs font-semibold text-rose-400">
            {(content.language === 'en' || content.language === 'en-GB' ? 'Item' : content.language === 'es' ? 'Elemento' : 'عنصر')} #{index + 1}
          </span>
        </div>
        <button
          type="button"
          onClick={() => removeWishlistItem(item.id)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          title={content.language === 'es' ? 'Eliminar' : 'Delete'}
        >
          <Trash2 size={16} />
        </button>
      </div>
      <Field label={content.language === 'en' || content.language === 'en-GB' ? 'Wish text' : content.language === 'es' ? 'Texto del deseo' : 'نص الأمنية'}>
        <TextInput
          value={item.text ?? ''}
          onChange={(v) => {
            updateWishlistItem(item.id, { text: v })
          }}
          placeholder={t.wishlistTextPlaceholder}
        />
      </Field>
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={item.completed}
          onChange={(e) => {
            updateWishlistItem(item.id, { completed: e.target.checked })
          }}
          className="h-4 w-4 rounded border-rose-200 text-rose-500 focus:ring-rose-200"
        />
        <span className="text-xs text-rose-800 font-medium">{t.wishlistCompleted}</span>
      </label>
    </Reorder.Item>
  )
}

export default function Dashboard() {
  const {
    isAdmin,
    adminPassword,
    adminLoginWithPassword,
    updateAdminPassword,
    adminLogout,
  } = useAdminAuth()
  const {
    content,
    isLoading,
    isDirty,
    syncStatus,
    syncError,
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
    reorderWishlist,
    addCountdown,
    updateCountdown,
    removeCountdown,
    reorderCountdowns,
    uploadMemoryImage,
    uploadGalleryImage,
    uploadMusic,
    addMusicTrack,
    removeMusic,
    updateMusicTrackTitle,
    reorderMusicTracks,
    musicUploadingIndex,
    musicUploadError,
    saveChanges,
    loadFromDatabase,
    undo,
    redo,
    canUndo,
    canRedo,
    siteNotFound,
    getClientSlug,
    t,
  } = useContent()
  const [activeTab, setActiveTab] = useState('general')
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [showQRModal, setShowQRModal] = useState(false)

  // 🧭 Auto-center selected tab in horizontal scrollable bar
  const tabsNavRef = useRef(null)
  const selectedTabRef = useRef(null)

  const centerItemInContainer = (container, element, smooth = true) => {
    if (!container || !element) return
    if (typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', inline: 'center', block: 'nearest' })
      return
    }
    const containerRect = container.getBoundingClientRect()
    const elementRect = element.getBoundingClientRect()
    const relativeLeft = elementRect.left - containerRect.left + container.scrollLeft
    const targetScrollLeft = relativeLeft - (containerRect.width / 2) + (elementRect.width / 2)
    container.scrollTo({
      left: targetScrollLeft,
      behavior: smooth ? 'smooth' : 'auto'
    })
  }

  useEffect(() => {
    if (activeTab && selectedTabRef.current && tabsNavRef.current) {
      const timer = setTimeout(() => {
        centerItemInContainer(tabsNavRef.current, selectedTabRef.current, true)
      }, 60)
      return () => clearTimeout(timer)
    }
  }, [activeTab])
  const [feedbackModal, setFeedbackModal] = useState({
    isOpen: false,
    type: 'success',
    title: '',
    message: '',
  })

  const [trackModes, setTrackModes] = useState({})
  const [showNewYearPreview, setShowNewYearPreview] = useState(false)
  const [showVideoIntroPreview, setShowVideoIntroPreview] = useState(false)
  const countdownsList = useMemo(() => {
    return (content?.countdowns || []).map((item, idx) => ({
      ...item,
      id: item.id || `cnt-${idx}`,
    }))
  }, [content?.countdowns])

  const handleAdminLogin = async (password) => {
    // ✅ مسح جلسة الزائر عند تسجيل دخول الأدمن لمنع الدخول التلقائي للموقع
    const parts = window.location.pathname.split('/').filter(Boolean)
    const slug = parts[0] && parts[0] !== 'soulove-admin' && parts[0] !== 'api' && parts[0] !== 'dashboard' ? parts[0] : ''
    if (typeof sessionStorage !== 'undefined') {
      if (slug) {
        sessionStorage.removeItem(`romantic-site-authenticated-${slug}`)
        sessionStorage.removeItem(`romantic-site-skip-intro`)
      }
    }
    try {
      adminLoginWithPassword(password)
      // مزامنة أحدث بيانات في الخلفية بدون تأخير فتح لوحة التحكم
      loadFromDatabase(true).catch(() => {})
    } catch (err) {
      console.error('Failed to load database content during admin login:', err)
      adminLogout()
    }
  }

  const handleSave = async () => {
    if (!adminPassword) {
      adminLogout()
      return
    }

    setIsSaving(true)
    setSaveMessage('')

    try {
      const result = await saveChanges(adminPassword)
      if (result?.nextLoginPassword) {
        updateAdminPassword(result.nextLoginPassword)
      }
      setFeedbackModal({
        isOpen: true,
        type: 'success',
        title: 'تم حفظ البيانات بنجاح 💖',
        message: 'تم حفظ جميع التعديلات والتغييرات على خادم البيانات بنجاح!',
      })
    } catch (error) {
      const isPassError = error?.code === 'invalid_password' || error?.message?.includes('invalid_password')
      if (isPassError) {
        adminLogout()
        setFeedbackModal({
          isOpen: true,
          type: 'error',
          title: 'كلمة المرور غير صحيحة ⚠️',
          message: 'يرجى إعادة تسجيل الدخول بكلمة المرور الحالية لحفظ البيانات.',
        })
      } else {
        setFeedbackModal({
          isOpen: true,
          type: 'error',
          title: 'فشل حفظ التعديلات ⚠️',
          message: error?.message || 'حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة مرة أخرى.',
        })
      }
    } finally {
      setIsSaving(false)
    }
  }

  const handlePreview = () => {
    grantVisitorPreviewAccess()
    const parts = window.location.pathname.split('/').filter(Boolean)
    const slug = parts[0] && parts[0] !== 'soulove-admin' && parts[0] !== 'api' ? parts[0] : ''
    const targetUrl = slug ? `/${slug}` : '/'
    window.open(targetUrl, '_blank')
  }

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault()
        e.returnValue = 'لديك تغييرات غير محفوظة، هل أنت تأكد من مغادرة الصفحة؟'
        return e.returnValue
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  if (siteNotFound || (!content && !isLoading)) {
    return <NotFound />
  }

  if (!isAdmin) {
    return <AdminLoginForm onLogin={handleAdminLogin} />
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'general':
        return (
          <Section
            title={t.generalSettings}
            description={t.generalDesc}
          >
            <Field label={t.siteNameLabel} hint={content.language === 'en' || content.language === 'en-GB' ? 'Appears in browser tab and dashboard' : content.language === 'es' ? 'Aparece en la pestaña del navegador y el panel' : 'يظهر في تبويب المتصفح ولوحة التحكم'}>
              <TextInput
                value={content.siteName}
                onChange={(v) => {
                  updateRoot('siteName', v)
                }}
              />
            </Field>
            <div className="rounded-2xl border border-amber-200/90 bg-amber-50/90 p-3.5 text-right my-1">
              <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <span>⚠️</span>
                <span>تنبيه: لا يسمح بأستخدام الحروف العربية أو المسافات في كلمات السر، تأكد من نسخ كلمة السر قبل الخروج.</span>
              </p>
            </div>

            <Field
              label={t.visitorPasswordLabel}
              hint={content.language === 'en' || content.language === 'en-GB' ? 'The password used by your partner to open the gift' : content.language === 'es' ? 'La contraseña que usa tu pareja para abrir el regalo' : 'الكلمة التي يستخدمها شريكك لفتح الهدية'}
            >
              <PasswordInput
                showCopy={true}
                value={content.password}
                onChange={(v) => {
                  updateRoot('password', v)
                }}
              />
            </Field>
            <Field
              label={t.adminPasswordLabel}
            >
              <PasswordInput
                showCopy={true}
                value={content.adminPassword || ''}
                onChange={(v) => {
                  updateRoot('adminPassword', v)
                }}
              />
            </Field>

            <div className="border-b border-rose-100 pb-3">
              <h3 className="font-display text-base font-bold text-rose-900">
                {content.language === 'es' ? 'Apariencia y Colores' : content.language === 'en' || content.language === 'en-GB' ? 'Appearance & Colors' : 'المظهر والألوان'}
              </h3>
              <p className="mt-1 text-xs text-rose-400">
                {content.language === 'es' ? 'Elige el estilo y el color del sitio — el fondo, el reproductor y los botones se adaptarán dinámicamente' : content.language === 'en' || content.language === 'en-GB' ? 'Choose the style and color of the site — page background, music player and buttons will adapt dynamically' : 'اختر نمط ولون الموقع — خلفية الصفحة وقارئ الأغاني والأزرار تتغير ديناميكياً بالكامل حسب لون العميل'}
              </p>
            </div>

            <Field
              label={content.language === 'es' ? 'Modo de fondo del sitio' : content.language === 'en' || content.language === 'en-GB' ? 'Site Background Mode' : 'نمط خلفية الموقع'}
              hint={content.language === 'es' ? 'Elige entre modo claro romántico o modo oscuro lujoso' : content.language === 'en' || content.language === 'en-GB' ? 'Choose between romantic light mode or luxurious dark mode' : 'اختر بين المظهر الفاتح الرومانسي أو المظهر الداكن الفخم'}
            >
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                <button
                  type="button"
                  onClick={() => updateField('appearance', 'mode', 'light')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-xs font-semibold border transition ${
                    (content.appearance?.mode ?? 'light') === 'light'
                      ? 'border-rose-400 bg-rose-50 text-rose-600 shadow-sm'
                      : 'border-rose-100 bg-white text-rose-400 hover:bg-rose-50/50'
                  }`}
                >
                  <span>☀️</span>
                  <span>{content.language === 'es' ? 'Claro' : content.language === 'en' || content.language === 'en-GB' ? 'Light' : 'فاتح'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField('appearance', 'mode', 'dark')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 text-xs font-semibold border transition ${
                    content.appearance?.mode === 'dark'
                      ? 'border-rose-400 bg-slate-900 text-rose-300 shadow-sm'
                      : 'border-rose-100 bg-white text-rose-400 hover:bg-rose-50/50'
                  }`}
                >
                  <span>🌙</span>
                  <span>{content.language === 'es' ? 'Oscuro' : content.language === 'en' || content.language === 'en-GB' ? 'Dark' : 'داكن'}</span>
                </button>
              </div>
            </Field>

            <Field
              label={content.language === 'es' ? 'Color primario' : content.language === 'en' || content.language === 'en-GB' ? 'Primary Color' : 'اللون الرئيسي'}
              hint={content.language === 'es' ? 'Elige entre colores preestablecidos o haz clic en la rueda de colores para elegir uno personalizado' : content.language === 'en' || content.language === 'en-GB' ? 'Choose from pre-set colors or click the color wheel to select a custom color' : 'اختر من درجات الألوان الجاهزة أو اضغط زر عجلة الألوان باللمس لاختيار أي لون'}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-6 gap-3 pt-1">
                  {[
                    '#e11d48', '#fb7185', '#f472b6', '#e879f9', '#c084fc', '#818cf8',
                    '#38bdf8', '#2dd4bf', '#34d399', '#fbbf24', '#f97316', '#ef4444'
                  ].map((color) => {
                    const isSelected = (content.appearance?.primaryColor || '#fb7185').toLowerCase() === color.toLowerCase()
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => {
                          updateField('appearance', 'primaryColor', color)
                        }}
                        className={`h-11 w-11 rounded-2xl border-2 border-white shadow-md transition-all duration-200 active:scale-90 ${
                          isSelected ? 'ring-2 ring-rose-500 ring-offset-2 scale-110' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`اختيار ${color}`}
                      />
                    )
                  })}
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50/50 p-2.5">
                  <label className="relative flex flex-1 cursor-pointer items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 shadow-sm border border-rose-100">
                    <span className="text-xs font-semibold text-rose-700">{content.language === 'es' ? '🎨 Rueda de colores táctil' : content.language === 'en' || content.language === 'en-GB' ? '🎨 Custom Color Wheel' : '🎨 عجلة الألوان باللمس'}</span>
                    <input
                      type="color"
                      value={content.appearance?.primaryColor || '#fb7185'}
                      onChange={(e) => {
                        updateField('appearance', 'primaryColor', e.target.value)
                      }}
                      className="h-8 w-12 cursor-pointer rounded-lg border-none p-0 bg-transparent"
                    />
                  </label>
                </div>
              </div>
            </Field>

            <Field
              label={content.language === 'es' ? 'Opacidad de corazones flotantes' : content.language === 'en' || content.language === 'en-GB' ? 'Flying Hearts Opacity' : 'شفافية القلوب الطائرة'}
              hint={content.language === 'es' ? 'Valores más altos hacen que los corazones sean más visibles en el fondo' : content.language === 'en' || content.language === 'en-GB' ? 'Higher values make the hearts appear more visible in the background' : 'كلما زادت، ظهرت القلوب أوضح في الخلفية'}
            >
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={content.appearance?.heartOpacity ?? 0.65}
                onChange={(e) => {
                  updateField('appearance', 'heartOpacity', Number(e.target.value))
                }}
                className="w-full accent-rose-400"
              />
              <span className="text-xs text-rose-400">
                {Math.round((content.appearance?.heartOpacity ?? 0.65) * 100)}%
              </span>
            </Field>

            <Field
              label={content.language === 'es' ? 'Símbolo de corazón del fondo' : content.language === 'en' || content.language === 'en-GB' ? 'Background Heart Symbol' : 'رمز قلب الخلفية'}
              hint={content.language === 'es' ? 'El corazón o emoji usado en el fondo animado' : content.language === 'en' || content.language === 'en-GB' ? 'The heart shape or emoji used in the animated background' : 'شكل القلب أو الإيموجي المستخدم في الخلفية المتحركة'}
            >
              <TextInput
                value={content.appearance?.backgroundHeart ?? '♥'}
                onChange={(v) => {
                  updateField('appearance', 'backgroundHeart', v)
                }}
                maxLength={5}
              />
            </Field>

            <Field
              label={content.language === 'es' ? 'Símbolo de login y explosión' : content.language === 'en' || content.language === 'en-GB' ? 'Login & Explosion Symbol' : 'رمز قلب الدخول والانفجار'}
              hint={content.language === 'es' ? 'El corazón o emoji usado en el login y explosiones' : content.language === 'en' || content.language === 'en-GB' ? 'The heart shape or emoji used in the login screen and explosions' : 'شكل القلب أو الإيموجي المستخدم في شاشة الدخول والانفجارات'}
            >
              <TextInput
                value={content.appearance?.pushHeart ?? '♥'}
                onChange={(v) => {
                  updateField('appearance', 'pushHeart', v)
                }}
                maxLength={5}
              />
            </Field>

            {/* Live Theme Preview Box */}
            <div className="mt-4 rounded-2xl border border-rose-100/80 bg-rose-50/40 p-4 space-y-2">
              <span className="text-xs font-bold text-rose-700 block">{content.language === 'es' ? '✨ Vista previa en vivo del tema y apariencia del sitio:' : content.language === 'en' || content.language === 'en-GB' ? 'Live preview of site theme and appearance:' : '✨ معاينة مباشرة لمظهر ولون الصفحة:'}</span>
              <div className="rounded-2xl p-4 transition-all theme-neumorph-card flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full theme-neumorph-disc flex items-center justify-center text-white text-xs font-bold shadow-md">
                    {content.appearance?.backgroundHeart || '♥'}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-rose-900">{content.language === 'es' ? 'Fondo del tema y reproductor de música' : content.language === 'en' || content.language === 'en-GB' ? 'Theme background and music player' : 'خلفية المظهر وقارئ الأغاني'}</p>
                    <p className="text-[10px] text-rose-600 font-semibold">{content.language === 'es' ? 'Cambia automática y dinámicamente según tu elección' : content.language === 'en' || content.language === 'en-GB' ? 'Changes automatically and dynamically based on your choice' : 'تتغيّر تلقائياً وبشكل ديناميكي حسب اختيارك'}</p>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold theme-neumorph-btn-active pointer-events-none shadow-sm">
                  {content.language === 'es' ? 'Color de botón' : content.language === 'en' || content.language === 'en-GB' ? 'Button Color' : 'لون الزر'}
                </span>
              </div>
            </div>
          </Section>
        )

      case 'newyear': {
        const ny = normalizeNewYear(content.newYear)
        const updateNY = (patch) => {
          updateRoot((prev) => ({
            ...prev,
            newYear: {
              ...DEFAULT_NEW_YEAR,
              ...normalizeNewYear(prev?.newYear),
              ...patch,
            },
          }))
        }

        return (
          <Section
            title="تهنئة رأس السنة 2027 ✨"
            description="بتظهر تلقائي أول ما الزائر يدخل الباسورد صح — بدون تايمر، وبألعاب نارية ذهبية واستيكر متحرك كيوت. تقدر تعدّلها أو تقفلها براحتك."
          >
            {/* ON / OFF Toggle + Live Preview Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200/70 bg-gradient-to-l from-amber-50/70 via-rose-50/60 to-white p-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={ny.enabled}
                  onClick={() => updateNY({ enabled: !ny.enabled })}
                  className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                    ny.enabled ? 'bg-gradient-to-r from-rose-500 to-amber-500' : 'bg-rose-200'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${
                      ny.enabled ? '-translate-x-7' : '-translate-x-1'
                    }`}
                  />
                </button>
                <div>
                  <p className="text-sm font-bold text-rose-900">
                    {ny.enabled ? 'التهنئة شغالة للزوار ✨' : 'التهنئة متوقفة حالياً'}
                  </p>
                  <p className="text-[11px] text-rose-500">
                    {ny.enabled
                      ? 'هتظهر مرة واحدة أول ما يدخل الباسورد صح'
                      : 'فعّلها عشان تفاجئ حبيبك/حبيبتك برأس السنة'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowNewYearPreview(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:scale-[1.03] active:scale-95 cursor-pointer"
              >
                <PartyPopper size={14} />
                <span>معاينة التهنئة دلوقتي</span>
              </button>
            </div>

            {/* Intro Video Selector */}
            <Field
              label="فيديو الدخلة بعد الباسورد 🎬"
              hint="الفيديو بيشتغل بصوته أول ما الزائر يفتح الباسورد، وبعدين يفتحله كارت التهنئة والأغنية"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {NEW_YEAR_INTRO_VIDEOS.map((vid) => {
                  const selected = (ny.introVideo || '2027-26') === vid.id
                  return (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => updateNY({ introVideo: vid.id })}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-3 text-xs font-bold transition active:scale-95 cursor-pointer ${
                        selected
                          ? 'border-rose-500 bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md ring-2 ring-rose-200'
                          : 'border-rose-200 bg-white text-rose-700 shadow-xs hover:border-rose-300 hover:bg-rose-50/70'
                      }`}
                    >
                      {selected && <Check size={13} strokeWidth={3} />}
                      <span>{vid.label}</span>
                    </button>
                  )
                })}
              </div>
              {getIntroVideoSrc(ny.introVideo) && (
                <button
                  type="button"
                  onClick={() => setShowVideoIntroPreview(true)}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/70 px-4 py-1.5 text-[11px] font-bold text-rose-700 transition hover:bg-rose-100 cursor-pointer"
                >
                  <span>تجربة فيديو الدخلة دلوقتي ▶</span>
                </button>
              )}
            </Field>

            {/* Animated Sticker Picker */}
            <Field
              label="اختار الاستيكر المتحرك 😻"
              hint="قطط جاهزة كيوت + استيكرات كرتون متحركة — كلهم شغالين من غير تحميل تقيل"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-1">
                {NEW_YEAR_STICKERS.map((item) => {
                  const selected = ny.sticker === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateNY({ sticker: item.id })}
                      className={`relative group flex flex-col items-center justify-between rounded-2xl border-2 p-2.5 transition-all cursor-pointer ${
                        selected
                          ? 'border-rose-500 bg-rose-50/90 shadow-md scale-[1.02] ring-2 ring-rose-200'
                          : 'border-rose-100 bg-white/80 hover:border-rose-200 hover:bg-rose-50/40'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white shadow-xs">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                      <div className="h-24 w-full flex items-center justify-center">
                        {item.id === 'none' ? (
                          <span className="text-xs font-semibold text-rose-300">بدون</span>
                        ) : (
                          <NewYearSticker type={item.id} className="w-24 h-24" />
                        )}
                      </div>
                      <span
                        className={`mt-1.5 text-[11px] font-bold ${
                          selected ? 'text-rose-800' : 'text-rose-500'
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Field>

            {/* Quick Egyptian Message Presets — Shows Active State Clearly */}
            <Field
              label="رسائل مصرية جاهزة (ضغطة واحدة)"
              hint="اختار الجو اللي يعجبك وعدّل الكلام زي ما تحب"
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {NEW_YEAR_PRESETS.map((preset) => {
                  const isActivePreset =
                    ny.title?.trim() === preset.title.trim() &&
                    ny.message?.trim() === preset.message.trim()
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateNY({
                          title: preset.title,
                          message: preset.message,
                          buttonText: preset.buttonText,
                        })
                      }
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2.5 text-xs font-bold transition active:scale-95 cursor-pointer ${
                        isActivePreset
                          ? 'border-rose-500 bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-md ring-2 ring-rose-200'
                          : 'border-rose-200 bg-white text-rose-700 shadow-xs hover:border-rose-300 hover:bg-rose-50/70'
                      }`}
                    >
                      {isActivePreset && <Check size={13} strokeWidth={3} />}
                      <span>{preset.label}</span>
                    </button>
                  )
                })}
              </div>
            </Field>

            {/* Custom Text Fields */}
            <Field label="عنوان التهنئة">
              <TextInput
                value={ny.title}
                onChange={(v) => updateNY({ title: v })}
                placeholder="كل سنة وإنتِ في قلبي ♥"
              />
            </Field>

            <Field label="رسالة التهنئة (بالمصري براحتك ♥)">
              <TextArea
                value={ny.message}
                onChange={(v) => updateNY({ message: v })}
                rows={4}
                placeholder="اكتب رسالتك الدافية لسنة 2027..."
              />
            </Field>

            <Field label="نص زرار الدخول">
              <TextInput
                value={ny.buttonText}
                onChange={(v) => updateNY({ buttonText: v })}
                placeholder="يلا نبدأ 2027 سوا ♥"
              />
            </Field>
          </Section>
        )
      }

      case 'music':
        const rawTracks = content.music?.tracks || []
        const tracksList = (rawTracks.length > 0
          ? rawTracks
          : (content.music?.src
            ? [{ id: 'default', title: content.music.title || (content.language === 'en' || content.language === 'en-GB' ? 'Our Song' : content.language === 'es' ? 'Nuestra canción' : 'أغنيتنا'), fileName: content.music.fileName || 'romantic.mp3', src: content.music.src }]
            : [{ id: 'track-1', title: (content.language === 'en' || content.language === 'en-GB' ? 'Track 1' : content.language === 'es' ? 'Pista 1' : 'أغنية 1'), fileName: '', src: '' }])).map((tr, idx) => ({
              ...tr,
              id: tr.id || `track-${idx}`,
            }))

        return (
          <Section
            title={t.musicSettings}
            description={t.musicDesc}
          >
            <Reorder.Group axis="y" values={tracksList} onReorder={reorderMusicTracks} className="space-y-6">
              {tracksList.map((track, idx) => {
                const trackKey = track.id || idx
                const titleText = (track.title || '').toLowerCase()
                const defaultIsVoice = track.isVoice || titleText.includes('بصوتي') || titleText.includes('تسجيل') || titleText.includes('صوتي')
                const currentMode = trackModes[trackKey] || (defaultIsVoice ? 'voice' : 'file')

                return (
                  <ReorderableMusicTrack
                    key={trackKey}
                    track={track}
                    idx={idx}
                    trackKey={trackKey}
                    currentMode={currentMode}
                    content={content}
                    t={t}
                    removeMusic={removeMusic}
                    updateMusicTrackTitle={updateMusicTrackTitle}
                    uploadMusic={uploadMusic}
                    musicUploadError={musicUploadError}
                    musicUploadingIndex={musicUploadingIndex}
                    setTrackModes={setTrackModes}
                  />
                )
              })}
            </Reorder.Group>

            {tracksList.length < 7 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => addMusicTrack({ isVoice: false })}
                  className="w-full rounded-xl border border-dashed border-rose-200 py-3 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 flex items-center justify-center gap-1.5"
                >
                  <Plus size={15} />
                  {content.language === 'en' || content.language === 'en-GB' ? '+ Add new song 🎵' : content.language === 'es' ? '+ Añadir nueva canción 🎵' : '+ إضافة أغنية جديدة 🎵'}
                </button>

                <button
                  type="button"
                  onClick={() => addMusicTrack({ isVoice: true })}
                  className="w-full rounded-xl border border-dashed border-rose-300 bg-rose-50/50 py-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100 flex items-center justify-center gap-1.5"
                >
                  <Mic size={15} className="text-rose-500" />
                  {content.language === 'en' || content.language === 'en-GB' ? '+ Add voice recording 🎙️' : content.language === 'es' ? '+ Grabar mensaje de voz 🎙️' : '+ إضافة رسالة بصوتي 🎙️'}
                </button>
              </div>
            )}
          </Section>
        )

      case 'login':
        return (
          <Section
            title={t.loginPageSettings}
            description={t.loginDesc}
          >
            {[
              ['eyebrow', t.fields.eyebrow],
              ['title', t.fields.title],
              ['subtitle', t.fields.subtitle],
              ['passwordLabel', t.fields.passwordLabel],
              ['placeholder', t.fields.placeholder],
              ['button', t.fields.button],
              ['error', t.fields.error],
              ['footer', t.fields.footer],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                {key === 'subtitle' ? (
                  <TextArea
                    value={content.login?.[key] ?? ''}
                    onChange={(v) => {
                      updateField('login', key, v)
                    }}
                  />
                ) : (
                  <TextInput
                    value={content.login?.[key] ?? ''}
                    onChange={(v) => {
                      updateField('login', key, v)
                    }}
                  />
                )}
              </Field>
            ))}
          </Section>
        )

      case 'welcome':
        return (
          <Section title={t.welcomeSettings} description={t.welcomeDesc}>
            <Field label={t.fields.eyebrow}>
              <TextInput
                value={content.welcome.eyebrow}
                onChange={(v) => {
                  updateField('welcome', 'eyebrow', v)
                }}
              />
            </Field>
            <Field label={t.fields.title}>
              <TextInput
                value={content.welcome.title}
                onChange={(v) => {
                  updateField('welcome', 'title', v)
                }}
              />
            </Field>
            <Field label={t.fields.subtitle}>
              <TextArea
                value={content.welcome.subtitle}
                onChange={(v) => {
                  updateField('welcome', 'subtitle', v)
                }}
                rows={4}
              />
            </Field>
          </Section>
        )

      case 'story':
        return (
          <Section title={t.storySettings} description={t.storyDesc}>
            <Field label={t.fields.eyebrow}>
              <TextInput
                value={content.story.eyebrow}
                onChange={(v) => {
                  updateField('story', 'eyebrow', v)
                }}
              />
            </Field>
            <Field label={t.fields.title}>
              <TextInput
                value={content.story.title}
                onChange={(v) => {
                  updateField('story', 'title', v)
                }}
              />
            </Field>

            <div className="rounded-xl border border-rose-100 bg-rose-50/30 p-4">
              <p className="mb-3 text-sm font-semibold text-rose-700">{t.firstMeetingSec}</p>
              <div className="space-y-3">
                <Field label={t.fields.label}>
                  <TextInput
                    value={content.story.firstMeeting.label}
                    onChange={(v) => {
                      updateNestedField('story', 'firstMeeting', 'label', v)
                    }}
                  />
                </Field>
                <Field label={t.fields.firstMeeting}>
                  <DateInput
                    value={content.dates.firstMeeting}
                    onChange={(v) => {
                      updateDate('firstMeeting', v)
                    }}
                  />
                </Field>
                <Field label={t.fields.description}>
                  <TextArea
                    value={content.story.firstMeeting.description}
                    onChange={(v) => {
                      updateNestedField('story', 'firstMeeting', 'description', v)
                    }}
                  />
                </Field>
              </div>
            </div>

            <div className="rounded-xl border border-rose-100 bg-rose-50/30 p-4">
              <p className="mb-3 text-sm font-semibold text-rose-700">{t.loveConfessionSec}</p>
              <div className="space-y-3">
                <Field label={t.fields.label}>
                  <TextInput
                    value={content.story.loveConfession.label}
                    onChange={(v) => {
                      updateNestedField('story', 'loveConfession', 'label', v)
                    }}
                  />
                </Field>
                <Field label={t.fields.loveConfession}>
                  <DateInput
                    value={content.dates.loveConfession}
                    onChange={(v) => {
                      updateDate('loveConfession', v)
                    }}
                  />
                </Field>
                <Field label={t.fields.message}>
                  <TextArea
                    value={content.story.loveConfession.message}
                    onChange={(v) => {
                      updateNestedField('story', 'loveConfession', 'message', v)
                    }}
                  />
                </Field>
              </div>
            </div>

            <p className="text-xs text-rose-400">
              {content.language === 'en' || content.language === 'en-GB' ? 'Relationship milestones appear only on Our Story page.' : content.language === 'es' ? 'Los hitos de la relación aparecen solo en la página de nuestra historia.' : 'ذكريات القصة تظهر في صفحة القصة فقط.'}
            </p>
          </Section>
        )

      case 'memories':
        return (
          <Section
            title={t.memoriesTab}
            description={content.language === 'en' || content.language === 'en-GB' ? 'Stories + dates in timeline — Our Story page only' : content.language === 'es' ? 'Historias + fechas en la línea de tiempo — Solo página de historia' : 'نص + تاريخ في خط الزمن — صفحة القصة فقط'}
          >
            <Reorder.Group axis="y" values={content.memories ?? []} onReorder={reorderMemories} className="space-y-4">
              {(content.memories ?? []).map((memory, index) => (
                <ReorderableMemoryItem
                  key={memory.id}
                  memory={memory}
                  index={index}
                  itemLabel={content.language === 'es' ? 'Recuerdo' : content.language === 'en' || content.language === 'en-GB' ? 'Memory' : 'ذكرى'}
                  imageHint={content.language === 'es' ? 'Imagen opcional' : content.language === 'en' || content.language === 'en-GB' ? 'Optional image' : 'صورة اختيارية (تُضغط تلقائياً)'}
                  onChange={(id, patch) => {
                    updateMemory(id, patch)
                  }}
                  onImageUpload={async (id, file) => {
                    try {
                      setSaveMessage(content.language === 'es' ? 'Subiendo y optimizando imagen...' : content.language === 'en' || content.language === 'en-GB' ? 'Uploading and optimizing image...' : 'جاري معالجة ورفع الصورة...')
                      await uploadMemoryImage(id, file)
                      setSaveMessage(content.language === 'es' ? '✓ ¡Imagen subida con éxito!' : content.language === 'en' || content.language === 'en-GB' ? '✓ Image uploaded successfully!' : '✓ تم رفع الصورة بنجاح!')
                    } catch (err) {
                      console.error('Upload error:', err)
                      const msg = err?.message || (content.language === 'es' ? '✗ Error al subir la imagen.' : content.language === 'en' || content.language === 'en-GB' ? '✗ Failed to upload image.' : '✗ فشل رفع الصورة، يرجى المحاولة مرة أخرى.')
                      setSaveMessage(msg.startsWith('✗') ? msg : `✗ ${msg}`)
                    }
                  }}
                  onImageRemove={(id) => {
                    updateMemory(id, { image: '', url: '' })
                  }}
                  onRemove={removeMemory}
                  canRemove={(content.memories ?? []).length > 0}
                />
              ))}
            </Reorder.Group>
            <button
              type="button"
              onClick={() => {
                addMemory()
              }}
              className="mt-4 w-full rounded-xl border border-dashed border-rose-200 py-3 text-sm font-medium text-rose-500 transition hover:border-rose-300 hover:bg-rose-50"
            >
              {content.language === 'es' ? '+ Añadir recuerdo a la historia' : content.language === 'en' || content.language === 'en-GB' ? '+ Add story memory' : '+ إضافة ذكرى للقصة'}
            </button>
          </Section>
        )

      case 'gallery':
        return (
          <>
            <Section 
              title={content.language === 'es' ? 'Títulos de la galería' : content.language === 'en' || content.language === 'en-GB' ? 'Gallery Titles' : 'عناوين المعرض'} 
              description={content.language === 'es' ? 'Textos de la página de la galería' : content.language === 'en' || content.language === 'en-GB' ? 'Gallery page texts' : 'نصوص صفحة الألبوم'}
            >
              <Field label={t.fields.eyebrow}>
                <TextInput
                  value={content.gallery.eyebrow}
                  onChange={(v) => {
                    updateField('gallery', 'eyebrow', v)
                  }}
                />
              </Field>
              <Field label={t.fields.title}>
                <TextInput
                  value={content.gallery.title}
                  onChange={(v) => {
                    updateField('gallery', 'title', v)
                  }}
                />
              </Field>
            </Section>

            <div className="mt-4">
              <Section
                title={t.galleryTab}
                description={content.language === 'es' ? 'Foto + Fecha + Descripción — Solo página de galería' : content.language === 'en' || content.language === 'en-GB' ? 'Photo + Date + Description — Gallery page only' : 'صورة + تاريخ + وصف — صفحة المعرض فقط'}
              >
                <Reorder.Group axis="y" values={content.galleryItems ?? []} onReorder={reorderGalleryItems} className="space-y-4">
                  {(content.galleryItems ?? []).map((item, index) => (
                    <ReorderableMemoryItem
                      key={item.id}
                      memory={item}
                      index={index}
                      itemLabel={content.language === 'es' ? 'Foto' : content.language === 'en' || content.language === 'en-GB' ? 'Photo' : 'صورة'}
                      imageHint={content.language === 'es' ? 'Subir foto' : content.language === 'en' || content.language === 'en-GB' ? 'Upload photo' : 'رفع صورة'}
                      onChange={(id, patch) => {
                        updateGalleryItem(id, patch)
                      }}
                      onImageUpload={async (id, file) => {
                        try {
                          setSaveMessage(content.language === 'es' ? 'Subiendo y optimizando imagen...' : content.language === 'en' || content.language === 'en-GB' ? 'Uploading and optimizing image...' : 'جاري معالجة ورفع الصورة...')
                          await uploadGalleryImage(id, file)
                          setSaveMessage(content.language === 'es' ? '✓ ¡Imagen subida con éxito!' : content.language === 'en' || content.language === 'en-GB' ? '✓ Image uploaded successfully!' : '✓ تم رفع الصورة بنجاح!')
                        } catch (err) {
                          console.error('Upload error:', err)
                          const msg = err?.message || (content.language === 'es' ? '✗ Error al subir la imagen.' : content.language === 'en' || content.language === 'en-GB' ? '✗ Failed to upload image.' : '✗ فشل رفع الصورة، يرجى المحاولة مرة أخرى.')
                          setSaveMessage(msg.startsWith('✗') ? msg : `✗ ${msg}`)
                        }
                      }}
                      onImageRemove={(id) => {
                        updateGalleryItem(id, { image: '', url: '' })
                      }}
                      onRemove={removeGalleryItem}
                      canRemove={(content.galleryItems ?? []).length > 0}
                    />
                  ))}
                </Reorder.Group>
                <button
                  type="button"
                  onClick={() => {
                    addGalleryItem()
                  }}
                  className="mt-4 w-full rounded-xl border border-dashed border-rose-200 py-3 text-sm font-medium text-rose-500 transition hover:border-rose-300 hover:bg-rose-50"
                >
                  {content.language === 'es' ? '+ Añadir foto a la galería' : content.language === 'en' || content.language === 'en-GB' ? '+ Add photo to gallery' : '+ إضافة صورة للمعرض'}
                </button>
              </Section>
            </div>
          </>
        )

      case 'countdowns':
        return (
          <Section
            title={t.countdownTab || 'العدادات التنازلية ⏳'}
            description={content.language === 'es' ? 'Administrar y seguir los contadores en vivo para próximos eventos' : content.language === 'en' || content.language === 'en-GB' ? 'Manage and track live countdowns for upcoming events' : 'إدارة ومتابعة العدادات التنازلية المباشرة للمناسبات القادمة'}
          >
            <Reorder.Group axis="y" values={countdownsList} onReorder={reorderCountdowns} className="space-y-4">
              {countdownsList.map((timer, idx) => (
                <ReorderableCountdownItem
                  key={timer.id || `cnt-${idx}`}
                  timer={timer}
                  idx={idx}
                  content={content}
                  removeCountdown={removeCountdown}
                  updateCountdown={updateCountdown}
                />
              ))}
            </Reorder.Group>

            <button
              type="button"
              onClick={addCountdown}
              className="mt-4 w-full rounded-xl border border-dashed border-rose-300 bg-rose-50/50 py-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100 flex items-center justify-center gap-1.5"
            >
              <Plus size={15} />
              {content.language === 'es' ? '+ Añadir nuevo contador ⏳' : content.language === 'en' || content.language === 'en-GB' ? '+ Add new countdown ⏳' : '+ إضافة عداد تنازلي جديد ⏳'}
            </button>
          </Section>
        )

      case 'final':
        return (
          <Section title={t.finalPageSettings || 'الصفحة الأخيرة'} description={t.finalPageDesc || 'الرسالة الختامية'}>
            <Field label={t.fields.eyebrow}>
              <TextInput
                value={content.final.eyebrow}
                onChange={(v) => {
                  updateField('final', 'eyebrow', v)
                }}
              />
            </Field>
            <Field label={t.fields.title}>
              <TextInput
                value={content.final.title}
                onChange={(v) => {
                  updateField('final', 'title', v)
                }}
              />
            </Field>
            <Field label={content.language === 'es' ? 'Mensaje' : content.language === 'en' || content.language === 'en-GB' ? 'Message' : 'الرسالة'}>
              <TextArea
                value={content.final.text}
                onChange={(v) => {
                  updateField('final', 'text', v)
                }}
                rows={6}
              />
            </Field>
          </Section>
        )

      case 'wishlist':
        return (
          <Section
            title={t.wishlistTab || 'قائمة الأمنيات'}
            description={t.wishlistDesc || 'حاجات نفسي نعملها سوا — تقدر تضيف وتعدل وتمسح العناصر'}
          >
            <Reorder.Group axis="y" values={content.wishlist ?? []} onReorder={reorderWishlist} className="space-y-4">
              {(content.wishlist ?? []).map((item, index) => (
                <ReorderableWishlistItem
                  key={item.id}
                  item={item}
                  index={index}
                  content={content}
                  t={t}
                  removeWishlistItem={removeWishlistItem}
                  updateWishlistItem={updateWishlistItem}
                />
              ))}
            </Reorder.Group>
            <button
              type="button"
              onClick={() => {
                addWishlistItem('')
              }}
              className="mt-4 w-full rounded-xl border border-dashed border-rose-200 py-3 text-sm font-medium text-rose-500 transition hover:border-rose-300 hover:bg-rose-50"
            >
              {t.addWishlistBtn}
            </button>
          </Section>
        )
      default:
        return null
    }
  }

  const activeSlug = getClientSlug()
  const visitorPath = activeSlug ? `/${activeSlug}` : '/'
  const siteDisplayName = formatSiteDisplayName(content?.siteName, activeSlug)

  const tabs = TABS.map(tab => ({
    ...tab,
    label: t[`${tab.id}Tab`] || t[`${tab.id.replace(/s$/, '')}Tab`] || tab.label
  }))

  return (
    <div className="min-h-dvh">
      {/* 📌 Fixed Top Navigation Bar for Mobile and Desktop */}
      <div className="fixed top-0 inset-x-0 z-40 backdrop-blur-md bg-[#ffeef2]/95 dark:bg-[#140819]/95 border-b border-rose-200/90 dark:border-rose-900/60 transition-colors shadow-sm">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-2.5 pb-2.5">
          <header className="mb-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            {/* Site Name & Save Status */}
            <div className="w-full sm:flex-1 min-w-0 flex items-center justify-between sm:block gap-2 overflow-hidden text-start">
              <p className="font-display text-sm sm:text-base font-bold text-rose-900 dark:text-rose-100 truncate">
                {siteDisplayName}
              </p>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 truncate shrink-0 sm:shrink">
                {saveMessage ||
                  (isDirty
                    ? (content.language === 'en' || content.language === 'en-GB' ? '● Unsaved changes — click Save' : content.language === 'es' ? '● Cambios sin guardar — haz clic en Guardar' : '● لديك تغييرات غير محفوظة — اضغط «حفظ»')
                    : (content.language === 'en' || content.language === 'en-GB' ? '✓ Content saved successfully' : content.language === 'es' ? '✓ Contenido guardado con éxito' : '✓ المحتوى محفوظ على قاعدة البيانات'))}
                <span className="ms-1 font-semibold">
                  {syncStatus === 'loading' && '⏳'}
                  {syncStatus === 'saving' && `💾 ${t.saving}`}
                  {syncStatus === 'error' && '⚠️'}
                  {syncError ? ` — ${syncError}` : ''}
                </span>
              </p>
            </div>

            {/* Action Buttons: Clear line on mobile, aligned right on desktop */}
            <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={redo}
                disabled={!canRedo}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-300 shadow-xs transition hover:bg-rose-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none active:scale-95 cursor-pointer"
                title={content.language === 'es' ? 'Rehacer' : 'Redo'}
              >
                <Redo size={14} />
              </button>
              <button
                type="button"
                onClick={undo}
                disabled={!canUndo}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-300 shadow-xs transition hover:bg-rose-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none active:scale-95 cursor-pointer"
                title={content.language === 'es' ? 'Deshacer' : 'Undo'}
              >
                <Undo size={14} />
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || syncStatus === 'loading' || !isDirty}
                className="flex flex-1 sm:flex-none justify-center items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-rose-600 hover:to-pink-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                <Save size={14} />
                {isSaving ? t.saving : (content.language === 'en' || content.language === 'en-GB' ? 'Save' : content.language === 'es' ? 'Guardar' : 'حفظ')}
              </button>
              <button
                type="button"
                onClick={handlePreview}
                className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-300 shadow-xs transition hover:bg-rose-50 dark:hover:bg-slate-800 cursor-pointer"
                title={content.language === 'es' ? 'Vista previa' : 'Preview site'}
              >
                <ExternalLink size={14} />
                <span className="hidden sm:inline">{content.language === 'es' ? 'Vista previa' : (content.language === 'en' || content.language === 'en-GB' ? 'Preview' : 'معاينة')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowQRModal(true)}
                className="flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-100/90 dark:bg-rose-950/40 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-200 shadow-xs transition hover:bg-rose-200 active:scale-95 cursor-pointer"
                title={content.language === 'es' ? 'Código QR' : 'QR Code'}
              >
                <QrCode size={14} className="text-rose-600 dark:text-rose-300" />
                <span>{content.language === 'es' ? 'Código QR' : (content.language === 'en' || content.language === 'en-GB' ? 'QR Code' : 'كود QR')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-200/80 dark:bg-rose-900/60 text-rose-700 dark:text-rose-200 transition hover:bg-rose-300 cursor-pointer"
                title={t.logoutBtn}
                aria-label={t.logoutBtn}
              >
                <LogOut size={16} />
              </button>
            </div>
          </header>

          <PWAInstallBanner />

          {/* Tabs row */}
          <nav ref={tabsNavRef} className="romantic-scrollbar flex gap-2 overflow-x-auto pb-0.5 scroll-smooth">
            {tabs.map(({ id, label, icon: Icon }) => {
              const isSelected = activeTab === id
              return (
                <button
                  key={id}
                  ref={isSelected ? selectedTabRef : null}
                  type="button"
                  onClick={(e) => {
                    setActiveTab(id)
                    centerItemInContainer(tabsNavRef.current, e.currentTarget, true)
                  }}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-xs'
                      : 'bg-white/80 dark:bg-slate-900/80 text-rose-600 dark:text-rose-300 hover:bg-white dark:hover:bg-slate-800 border border-rose-100/60 dark:border-rose-900/40'
                  }`}
                >
                  <Icon size={13} />
                  {label}
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Main Scrollable Content Container */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-36 sm:pt-32 pb-12">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {renderTab()}
        </motion.div>

        <p className="mt-8 text-center text-xs text-rose-400">
          <Link to={visitorPath} className="underline hover:text-rose-600 font-medium">
            {siteDisplayName}
          </Link>
        </p>

        {showLogoutModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl bg-white border border-rose-100 p-6 text-center shadow-2xl space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-100 text-rose-500 flex items-center justify-center mx-auto">
                <LogOut size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-rose-900">تأكيد تسجيل الخروج</h3>
                <p className="text-xs text-rose-500 mt-1">هل أنت متأكد من رغبتك في الخروج من لوحة التحكم؟</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-rose-200 bg-rose-50/50 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutModal(false)
                    adminLogout()
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-400 to-pink-500 text-white text-xs font-semibold shadow-md transition-all hover:from-rose-500 hover:to-pink-600"
                >
                  تسجيل الخروج
                </button>
              </div>
            </div>
          </div>
        )}

        <FeedbackModal
          isOpen={feedbackModal.isOpen}
          onClose={() => setFeedbackModal((prev) => ({ ...prev, isOpen: false }))}
          type={feedbackModal.type}
          title={feedbackModal.title}
          message={feedbackModal.message}
        />

        <QRCodeModal
          isOpen={showQRModal}
          onClose={() => setShowQRModal(false)}
          slug={window.location.pathname.split('/').filter(Boolean)[0] || 'default'}
        />

        <NewYearGreeting
          isOpen={showNewYearPreview}
          config={content?.newYear}
          primaryColor={content?.appearance?.primaryColor || '#fb7185'}
          onClose={() => setShowNewYearPreview(false)}
        />

        <NewYearVideoIntro
          isOpen={showVideoIntroPreview}
          src={getIntroVideoSrc(content?.newYear?.introVideo ?? '2027-26')}
          onComplete={() => setShowVideoIntroPreview(false)}
        />
      </div>
    </div>
  )
}
