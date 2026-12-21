import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import NewYearSticker from './NewYearStickers'
import { normalizeNewYear } from '../data/newYearDefaults'

/**
 * Full-screen cinematic New Year 2027 celebration overlay.
 * - BIG, lush glowing HTML5 Canvas fireworks rendered ABOVE the card (z-30, pointer-events-none)
 *   so tap/click bursts shine right where you touch — even on the card itself!
 * - Matches Soulove's exact site theme identity (light & dark mode via --theme-* CSS vars)
 * - NO close X button, NO sparkles icon, NO eyebrow pill above the year
 * - Smooth 2026 -> 2027 year reveal, NO forced timer
 */
function FireworksCanvas({ burstTriggerRef, primaryColor = '#fb7185' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    const handleResize = () => {
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', handleResize)

    const palette = ['#fbbf24', '#f59e0b', '#fb7185', '#f43f5e', '#fde68a', primaryColor]
    const particles = []
    const rockets = []

    function spawnBurst(x, y, count = 68, power = 1.45) {
      if (prefersReduced) return
      const mainColor = palette[Math.floor(Math.random() * palette.length)]
      const ringColor = palette[Math.floor(Math.random() * palette.length)]

      // Outer lush shell with trails
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25
        const speed = (Math.random() * 5.2 + 2.6) * power
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: Math.random() * 0.011 + 0.0085,
          color: i % 5 === 0 ? '#ffffff' : mainColor,
          size: Math.random() * 3.4 + 2.2,
          twinkle: Math.random() > 0.45,
        })
      }

      // Inner bright core ring
      const innerCount = Math.round(count * 0.45)
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount + (Math.random() - 0.5) * 0.2
        const speed = (Math.random() * 2.8 + 1.0) * power
        particles.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: Math.random() * 0.015 + 0.012,
          color: i % 2 === 0 ? '#fef08a' : ringColor,
          size: Math.random() * 3.0 + 1.8,
          twinkle: true,
        })
      }
    }

    function launchRocket(targetX, targetY) {
      if (prefersReduced) return
      const startX = targetX ?? width * (0.12 + Math.random() * 0.76)
      const destY = targetY ?? height * (0.12 + Math.random() * 0.34)
      rockets.push({
        x: startX,
        y: height + 10,
        px: startX,
        py: height + 10,
        ty: destY,
        vy: -(11.5 + Math.random() * 4.5),
        color: '#fbbf24',
      })
    }

    if (burstTriggerRef) {
      burstTriggerRef.current = (x, y) => {
        spawnBurst(x, y, 76, 1.55)
      }
    }

    // Grand BIG opening fireworks
    const openingTimers = []
    if (!prefersReduced) {
      openingTimers.push(setTimeout(() => spawnBurst(width * 0.22, height * 0.22, 78, 1.6), 120))
      openingTimers.push(setTimeout(() => spawnBurst(width * 0.78, height * 0.2, 78, 1.6), 340))
      openingTimers.push(setTimeout(() => spawnBurst(width * 0.5, height * 0.14, 90, 1.75), 620))
    }

    const autoLaunchTimer = prefersReduced
      ? null
      : setInterval(() => {
          if (document.visibilityState === 'visible') {
            launchRocket()
          }
        }, 1450)

    let rafId = 0
    let tick = 0
    const render = () => {
      tick += 0.04
      ctx.clearRect(0, 0, width, height)

      // Ascending rockets with glowing tails
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i]
        r.px = r.x
        r.py = r.y
        r.y += r.vy
        r.vy *= 0.982

        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)'
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(r.px, r.py + 12)
        ctx.lineTo(r.x, r.y)
        ctx.stroke()

        ctx.fillStyle = '#fffbeb'
        ctx.beginPath()
        ctx.arc(r.x, r.y, 4, 0, Math.PI * 2)
        ctx.fill()

        if (r.y <= r.ty || r.vy > -3.0) {
          spawnBurst(r.x, r.y, 72, 1.5)
          rockets.splice(i, 1)
        }
      }

      // Lush glowing particles with motion tails
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.px = p.x
        p.py = p.y
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.964
        p.vy = p.vy * 0.964 + 0.075
        p.alpha -= p.decay

        if (p.alpha <= 0) {
          particles.splice(i, 1)
          continue
        }

        const flicker = p.twinkle ? 0.65 + 0.35 * Math.sin(tick * 10 + i) : 1
        const alpha = Math.max(0, p.alpha * flicker)

        // Luminous trail
        ctx.globalAlpha = alpha * 0.55
        ctx.strokeStyle = p.color
        ctx.lineWidth = p.size * 0.7
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(p.px, p.py)
        ctx.lineTo(p.x, p.y)
        ctx.stroke()

        // Outer soft halo
        ctx.globalAlpha = alpha * 0.32
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2)
        ctx.fill()

        // Bright core spark
        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      if (autoLaunchTimer) clearInterval(autoLaunchTimer)
      openingTimers.forEach(clearTimeout)
      window.removeEventListener('resize', handleResize)
    }
  }, [burstTriggerRef, primaryColor])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-30 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  )
}

export default function NewYearGreeting({
  isOpen,
  config,
  primaryColor = '#fb7185',
  onClose,
}) {
  const data = normalizeNewYear(config)
  const [showNewYear, setShowNewYear] = useState(false)
  const burstTriggerRef = useRef(null)
  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  useEffect(() => {
    if (!isOpen) {
      setShowNewYear(false)
      return undefined
    }
    const timer = setTimeout(() => setShowNewYear(true), 620)
    return () => clearTimeout(timer)
  }, [isOpen])

  const triggerFirework = (e) => {
    if (burstTriggerRef.current && typeof e?.clientX === 'number') {
      burstTriggerRef.current(e.clientX, e.clientY)
    }
  }

  const handleEnterClick = (e) => {
    e.stopPropagation()
    if (burstTriggerRef.current) {
      const rect = e.currentTarget.getBoundingClientRect()
      burstTriggerRef.current(rect.left + rect.width / 2, rect.top + rect.height / 2)
    }
    setTimeout(() => {
      onClose?.()
    }, 280)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="new-year-2027-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          onClick={triggerFirework}
          dir="rtl"
          className="fixed inset-0 z-[999] flex items-center justify-center p-4 sm:p-6 overflow-y-auto select-none cursor-pointer"
          style={{
            background: isDark
              ? 'radial-gradient(circle at 50% 30%, rgba(var(--theme-rgb, 251, 113, 133), 0.22), rgba(10, 8, 16, 0.92))'
              : 'radial-gradient(circle at 50% 30%, rgba(var(--theme-rgb, 251, 113, 133), 0.20), rgba(255, 241, 242, 0.88))',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          {/* Subtle ambient romantic backdrop blended to match theme */}
          <img
            src="/new-year-bg.jpg"
            alt=""
            aria-hidden="true"
            className={`fixed inset-0 w-full h-full object-cover pointer-events-none ${
              isDark ? 'opacity-30' : 'opacity-18 mix-blend-multiply'
            }`}
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />

          {/* Main Card — Matches Soulove's Exact Brand Identity (Light & Dark Mode) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -16 }}
            transition={{ type: 'spring', stiffness: 210, damping: 22 }}
            onClick={triggerFirework}
            className="relative z-10 w-full max-w-md rounded-4xl border px-6 py-8 sm:px-8 sm:py-10 text-center"
            style={{
              background: isDark
                ? 'linear-gradient(160deg, var(--theme-100, #231622) 0%, rgba(16, 12, 22, 0.92) 100%)'
                : 'linear-gradient(160deg, rgba(255, 255, 255, 0.94) 0%, var(--theme-50, #fff1f2) 100%)',
              borderColor: isDark
                ? 'rgba(var(--theme-rgb, 251, 113, 133), 0.35)'
                : 'rgba(var(--theme-rgb, 251, 113, 133), 0.25)',
              boxShadow: isDark
                ? '0 24px 64px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.05) inset'
                : '0 22px 60px rgba(var(--theme-rgb, 251, 113, 133), 0.22), 0 0 0 1px rgba(255, 255, 255, 0.85) inset',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
            }}
          >
            {/* Animated Year Flip: 2026 -> 2027 (Clean, NO eyebrow above it) */}
            <div className="relative h-16 sm:h-20 flex items-center justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                {!showNewYear ? (
                  <motion.span
                    key="year-2026"
                    initial={{ opacity: 1, y: 0, scale: 0.95 }}
                    exit={{ opacity: 0, y: -42, filter: 'blur(6px)', scale: 0.85 }}
                    transition={{ duration: 0.42, ease: 'easeInOut' }}
                    className="font-display text-5xl sm:text-6xl font-black tracking-widest tabular-nums text-rose-300"
                  >
                    2026
                  </motion.span>
                ) : (
                  <motion.span
                    key="year-2027"
                    initial={{ opacity: 0, y: 42, scale: 0.72, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                    transition={{ type: 'spring', stiffness: 185, damping: 16 }}
                    className="font-display text-6xl sm:text-7xl font-black tracking-widest tabular-nums bg-clip-text text-transparent"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${primaryColor} 0%, var(--theme-600, #e11d48) 55%, #f59e0b 100%)`,
                      filter: `drop-shadow(0 6px 18px rgba(var(--theme-rgb, 244, 63, 94), 0.30))`,
                    }}
                  >
                    2027
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            {/* Cute Animated Sticker */}
            {data.sticker !== 'none' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.22, type: 'spring', stiffness: 200, damping: 15 }}
                className="my-4"
              >
                <NewYearSticker type={data.sticker} className="w-36 h-36 sm:w-40 sm:h-40" />
              </motion.div>
            )}

            {/* Title — Matches Soulove Typography */}
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32 }}
              className="font-display mt-2 text-2xl sm:text-3xl font-bold text-rose-900 leading-snug"
            >
              {data.title}
            </motion.h2>

            {/* Egyptian Romantic Message */}
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.46 }}
              className="mt-3.5 text-sm sm:text-base leading-loose text-rose-700 font-medium whitespace-pre-line"
            >
              {data.message}
            </motion.p>

            {/* CTA Button — Sleek, classy, borderless pill matching site theme */}
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.58 }}
              whileHover={{ scale: 1.04, y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleEnterClick}
              className="mt-6 inline-flex items-center justify-center rounded-full px-9 py-2.5 text-sm font-semibold text-white transition-shadow duration-300 cursor-pointer border-0 outline-none"
              style={{
                background: `linear-gradient(135deg, ${primaryColor} 0%, var(--theme-600, #e11d48) 100%)`,
                boxShadow:
                  '0 10px 24px -6px rgba(var(--theme-rgb, 244, 63, 94), 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
              }}
            >
              <span className="font-display tracking-wide">{data.buttonText}</span>
            </motion.button>

            <p className="mt-3.5 text-[11px] text-rose-400">
              المس الشاشة في أي مكان عشان تطلّع ألعاب نارية
            </p>
          </motion.div>

          {/* Interactive Fireworks Canvas ABOVE the card so every tap bursts visibly! */}
          <FireworksCanvas burstTriggerRef={burstTriggerRef} primaryColor={primaryColor} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
