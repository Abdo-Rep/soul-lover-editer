import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

/**
 * Full-screen cinematic New Year video intro player.
 * - Mobile (9:16 portrait): fills screen edge-to-edge smoothly
 * - Desktop: sleek centered portrait frame over soft velvet glow so nothing gets cropped
 * - Plays WITH audio (triggered by login button gesture); auto-falls back to muted if browser blocks
 * - Clean minimal skip button ONLY (no mute icon), smooth fade out at the end!
 */
export default function NewYearVideoIntro({
  isOpen,
  src,
  onComplete,
}) {
  const videoRef = useRef(null)
  const completedRef = useRef(false)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    if (!isOpen || !src) return undefined
    completedRef.current = false
    setIsReady(false)

    const video = videoRef.current
    if (!video) return undefined

    video.currentTime = 0
    video.muted = false

    const tryPlay = async () => {
      try {
        await video.play()
      } catch {
        // Browser blocked unmuted autoplay — gracefully fall back to muted
        try {
          video.muted = true
          await video.play()
        } catch {
          finish()
        }
      }
    }

    tryPlay()

    // Safety fallback timeout (15s) in case video stalls on a very slow network
    const safetyTimer = setTimeout(() => {
      if (!completedRef.current && video.readyState < 2) {
        finish()
      }
    }, 15000)

    return () => {
      clearTimeout(safetyTimer)
      video.pause()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, src])

  const finish = () => {
    if (completedRef.current) return
    completedRef.current = true
    const video = videoRef.current
    if (video) video.pause()
    onComplete?.()
  }

  return (
    <AnimatePresence>
      {isOpen && src && (
        <motion.div
          key="ny-video-intro-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
          dir="rtl"
          className="fixed inset-0 z-[1000] flex items-center justify-center overflow-hidden bg-[#120710]"
        >
          {/* Ambient glow on desktop widescreens */}
          <div
            className="pointer-events-none fixed inset-0 opacity-45"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(251, 113, 133, 0.35), rgba(18, 7, 16, 0.96) 72%)',
            }}
          />

          {/* Subtle loading pulse before first frame paints */}
          {!isReady && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-10 w-10 rounded-full border-2 border-rose-200/30 border-t-amber-200 animate-spin" />
            </div>
          )}

          {/* Main Video — full-bleed on mobile portrait, framed elegantly on desktop */}
          <video
            ref={videoRef}
            src={src}
            playsInline
            preload="auto"
            onCanPlay={() => setIsReady(true)}
            onEnded={finish}
            onError={finish}
            className={`relative z-10 h-full w-full object-cover sm:w-auto sm:max-h-[96dvh] sm:rounded-3xl sm:object-contain sm:shadow-[0_24px_80px_rgba(0,0,0,0.65)] transition-opacity duration-300 ${
              isReady ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Minimal sleek skip button ONLY (no mute button) */}
          <div className="fixed inset-x-0 bottom-6 z-20 flex justify-center px-6">
            <button
              type="button"
              onClick={finish}
              className="rounded-full bg-black/40 px-6 py-2 text-xs font-semibold text-white/90 backdrop-blur-md transition hover:bg-black/60 active:scale-95 cursor-pointer border-0 outline-none"
            >
              تخطي
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
