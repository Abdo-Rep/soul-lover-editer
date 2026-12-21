import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import NewYearSticker from './NewYearStickers'
import { normalizeNewYear } from '../data/newYearDefaults'

/**
 * Full-screen cardless cinematic New Year 2027 reveal.
 * Sequence:
 *   1. Stage '2026'   -> giant 2026 alone on full screen
 *   2. Stage '2027'   -> transforms smoothly into giant 2027 alone with BIG fireworks
 *   3. Stage 'reveal' -> 2027 glides up smoothly, then sticker, title, Egyptian message & sleek button fade in directly on the open screen (NO card box!)
 * - BIG glowing HTML5 Canvas fireworks rendered ABOVE content (z-30, pointer-events-none) so tap bursts work everywhere!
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

    const openingTimers = []
    if (!prefersReduced) {
      openingTimers.push(setTimeout(() => spawnBurst(width * 0.24, height * 0.26, 76, 1.55), 750))
      openingTimers.push(setTimeout(() => spawnBurst(width * 0.76, height * 0.24, 76, 1.55), 950))
      openingTimers.push(setTimeout(() => spawnBurst(width * 0.5, height * 0.38, 92, 1.75), 1100))
    }

    const autoLaunchTimer = prefersReduced
      ? null
      : setInterval(() => {
          if (document.visibilityState === 'visible') {
            launchRocket()
          }
        }, 1500)

    let rafId = 0
    let tick = 0
    const render = () => {
      tick += 0.04
      ctx.clearRect(0, 0, width, height)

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

        ctx.globalAlpha = alpha * 0.55
        ctx.strokeStyle = p.color
        ctx.lineWidth = p.size * 0.7
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(p.px, p.py)
        ctx.lineTo(p.x, p.y)
        ctx.stroke()

        ctx.globalAlpha = alpha * 0.32
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2)
        ctx.fill()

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
  // '2026' -> '2027' -> 'reveal'
  const [stage, setStage] = useState('2026')
  const burstTriggerRef = useRef(null)
  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

  useEffect(() => {
    if (!isOpen) {
      setStage('2026')
      return undefined
    }
    setStage('2026')
    const t1 = setTimeout(() => setStage('2027'), 750)
    const t2 = setTimeout(() => setStage('reveal'), 1750)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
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
    }, 260)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="new-year-2027-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          onClick={triggerFirework}
          dir="rtl"
          className="fixed inset-0 z-[999] flex flex-col items-center justify-center p-6 overflow-y-auto select-none cursor-pointer text-center"
          style={{
            background: isDark
              ? 'radial-gradient(circle at 50% 35%, rgba(var(--theme-rgb, 251, 113, 133), 0.24), rgba(10, 8, 16, 0.96) 72%)'
              : 'radial-gradient(circle at 50% 35%, #ffffff 0%, var(--theme-50, #fff1f2) 55%, var(--theme-100, #ffe4e6) 100%)',
          }}
        >
          {/* Pure CSS airy luxury silk & champagne bokeh backdrop (adapts to every client's theme!) */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
            <div
              className="absolute -top-24 -right-24 h-80 w-80 sm:h-[26rem] sm:w-[26rem] rounded-full blur-3xl"
              style={{
                background: isDark
                  ? 'radial-gradient(circle, rgba(251, 191, 36, 0.22), transparent 70%)'
                  : 'radial-gradient(circle, rgba(253, 230, 138, 0.55), transparent 70%)',
              }}
            />
            <div
              className="absolute -bottom-28 -left-24 h-80 w-80 sm:h-[28rem] sm:w-[28rem] rounded-full blur-3xl"
              style={{
                background: isDark
                  ? 'radial-gradient(circle, rgba(var(--theme-rgb, 251, 113, 133), 0.28), transparent 70%)'
                  : 'radial-gradient(circle, rgba(var(--theme-rgb, 251, 113, 133), 0.28), transparent 70%)',
              }}
            />
            <div
              className="absolute top-1/4 -left-16 h-60 w-60 rounded-full blur-3xl"
              style={{
                background: isDark
                  ? 'radial-gradient(circle, rgba(251, 191, 36, 0.14), transparent 70%)'
                  : 'radial-gradient(circle, rgba(254, 205, 211, 0.55), transparent 70%)',
              }}
            />
            <div
              className="absolute bottom-1/4 -right-12 h-56 w-56 rounded-full blur-3xl"
              style={{
                background: isDark
                  ? 'radial-gradient(circle, rgba(var(--theme-rgb, 251, 113, 133), 0.18), transparent 70%)'
                  : 'radial-gradient(circle, rgba(253, 230, 138, 0.42), transparent 70%)',
              }}
            />
            {/* Delicate static bokeh circles */}
            <span
              className="absolute top-[14%] right-[14%] h-14 w-14 rounded-full blur-md"
              style={{ background: isDark ? 'rgba(253,230,138,0.12)' : 'rgba(253,230,138,0.45)' }}
            />
            <span
              className="absolute top-[22%] left-[12%] h-10 w-10 rounded-full blur-md"
              style={{ background: isDark ? 'rgba(253,164,175,0.12)' : 'rgba(253,164,175,0.35)' }}
            />
            <span
              className="absolute bottom-[18%] right-[18%] h-12 w-12 rounded-full blur-md"
              style={{ background: isDark ? 'rgba(253,164,175,0.10)' : 'rgba(253,164,175,0.30)' }}
            />
          </div>

          {/* Open, cardless centered stack */}
          <div className="relative z-10 flex w-full max-w-md flex-col items-center justify-center">
            {/* STAGE 1 & 2: Giant 2026 -> 2027 alone first, then glides up cleanly */}
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
              className="relative flex items-center justify-center"
            >
              <AnimatePresence mode="wait">
                {stage === '2026' ? (
                  <motion.span
                    key="year-2026"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, y: -48, filter: 'blur(10px)', scale: 0.8 }}
                    transition={{ duration: 0.45, ease: 'easeInOut' }}
                    className={`font-display font-black tracking-widest tabular-nums text-7xl sm:text-8xl ${
                      isDark ? 'text-white/55' : 'text-rose-300'
                    }`}
                  >
                    2026
                  </motion.span>
                ) : (
                  <motion.span
                    key="year-2027"
                    initial={{ opacity: 0, y: 48, scale: 0.65, filter: 'blur(10px)' }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: stage === 'reveal' ? 0.86 : 1.08,
                      filter: 'blur(0px)',
                    }}
                    transition={{ type: 'spring', stiffness: 165, damping: 16 }}
                    className="font-display font-black tracking-widest tabular-nums text-7xl sm:text-8xl bg-clip-text text-transparent"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${primaryColor} 0%, var(--theme-600, #e11d48) 55%, #f59e0b 100%)`,
                      filter: 'drop-shadow(0 8px 24px rgba(var(--theme-rgb, 244, 63, 94), 0.32))',
                    }}
                  >
                    2027
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>

            {/* STAGE 3: Sticker, Title, Message, and sleek Button appear AFTER 2026 -> 2027 */}
            <AnimatePresence>
              {stage === 'reveal' && (
                <motion.div
                  key="ny-reveal-content"
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="flex w-full flex-col items-center"
                >
                  {/* Still, borderless sticker */}
                  {data.sticker !== 'none' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.82 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.1, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-3 mb-4"
                    >
                      <NewYearSticker type={data.sticker} className="w-40 h-40 sm:w-44 sm:h-44" />
                    </motion.div>
                  )}

                  {/* Title */}
                  <motion.h2
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.45 }}
                    className={`font-display text-2xl sm:text-[2rem] font-extrabold leading-snug tracking-tight ${
                      isDark ? 'text-white' : 'text-rose-900'
                    }`}
                  >
                    {data.title}
                  </motion.h2>

                  {/* Delicate luxury divider hairline */}
                  <motion.div
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    transition={{ delay: 0.34, duration: 0.45 }}
                    className="my-3.5 h-[1.5px] w-16 rounded-full"
                    style={{
                      background: isDark
                        ? 'linear-gradient(90deg, transparent, rgba(253,230,138,0.65), transparent)'
                        : `linear-gradient(90deg, transparent, ${primaryColor}, transparent)`,
                      opacity: isDark ? 0.85 : 0.45,
                    }}
                  />

                  {/* Egyptian Romantic Message — luxury love-letter typography */}
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.42, duration: 0.45 }}
                    className={`max-w-[22rem] text-[15px] sm:text-[17px] leading-[2.1] font-medium whitespace-pre-line ${
                      isDark ? 'text-rose-50/90' : 'text-rose-800/90'
                    }`}
                  >
                    {data.message}
                  </motion.p>

                  {/* Sleek, classy, borderless pill button */}
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.58, duration: 0.45 }}
                    whileHover={{ scale: 1.04, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleEnterClick}
                    className="mt-7 inline-flex items-center justify-center rounded-full px-9 py-2.5 text-sm font-semibold text-white transition-shadow duration-300 cursor-pointer border-0 outline-none"
                    style={{
                      background: `linear-gradient(135deg, ${primaryColor} 0%, var(--theme-600, #e11d48) 100%)`,
                      boxShadow:
                        '0 10px 24px -6px rgba(var(--theme-rgb, 244, 63, 94), 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
                    }}
                  >
                    <span className="font-display tracking-wide">{data.buttonText}</span>
                  </motion.button>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.78 }}
                    className={`mt-4 text-[11px] ${
                      isDark ? 'text-rose-200/50' : 'text-rose-400'
                    }`}
                  >
                    المس الشاشة في أي مكان عشان تطلّع ألعاب نارية
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Fireworks Canvas ABOVE everything */}
          <FireworksCanvas burstTriggerRef={burstTriggerRef} primaryColor={primaryColor} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
