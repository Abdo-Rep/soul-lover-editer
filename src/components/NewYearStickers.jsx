import { motion } from 'framer-motion'

/**
 * Hand-crafted Kawaii 60fps animated SVG stickers + viral Mochi-cat plush stickers
 * animated with smooth squash/stretch, tilt, and floating hearts.
 */

function FloatingMiniHeart({ x, y, delay = 0, scale = 1, color = '#fb7185' }) {
  return (
    <motion.g
      initial={{ opacity: 0, y: 0, scale: scale * 0.6 }}
      animate={{
        opacity: [0, 1, 1, 0],
        y: [-2, -16, -28],
        scale: [scale * 0.6, scale * 1.05, scale * 0.75],
      }}
      transition={{ duration: 2.2, repeat: Infinity, delay, ease: 'easeOut' }}
    >
      <path
        transform={`translate(${x} ${y})`}
        d="M0 -3 C-3 -8 -10 -4 -5 2 L0 7 L5 2 C10 -4 3 -8 0 -3 Z"
        fill={color}
      />
    </motion.g>
  )
}

function SparkleStar({ x, y, size = 6, delay = 0, color = '#fbbf24' }) {
  return (
    <motion.path
      d={`M${x} ${y - size} Q${x} ${y} ${x + size} ${y} Q${x} ${y} ${x} ${y + size} Q${x} ${y} ${x - size} ${y} Q${x} ${y} ${x} ${y - size} Z`}
      fill={color}
      animate={{ scale: [0.4, 1.25, 0.4], opacity: [0.35, 1, 0.35], rotate: [0, 15, 0] }}
      transition={{ duration: 1.8, repeat: Infinity, delay, ease: 'easeInOut' }}
      style={{ transformOrigin: `${x}px ${y}px` }}
    />
  )
}

function AnimatedMochiSticker({ src, type }) {
  const animations = {
    'mochi-kiss': {
      animate: { rotate: [-2.5, 2.5, -2.5], scale: [1, 1.045, 1], y: [0, -4, 0] },
      transition: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' },
    },
    'mochi-hug': {
      animate: { scale: [1, 1.06, 1], y: [0, -5, 0] },
      transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
    },
    'mochi-gift': {
      animate: { y: [0, -7, 0], rotate: [-2, 2, -2] },
      transition: { duration: 1.35, repeat: Infinity, ease: 'easeInOut' },
    },
    'mochi-night': {
      animate: { scale: [1, 1.03, 1], y: [0, -2, 0] },
      transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
    },
  }
  const anim = animations[type] || animations['mochi-kiss']

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Subtle floating hearts around the sticker */}
      <motion.span
        className="absolute -top-1 right-2 text-rose-400 text-xs leading-none pointer-events-none"
        animate={{ y: [0, -14], opacity: [0, 1, 0], scale: [0.7, 1.15, 0.8] }}
        transition={{ duration: 2.0, repeat: Infinity, ease: 'easeOut' }}
      >
        ♥
      </motion.span>
      <motion.span
        className="absolute top-2 -left-1 text-amber-400 text-[10px] leading-none pointer-events-none"
        animate={{ y: [0, -12], opacity: [0, 1, 0], scale: [0.6, 1.1, 0.7] }}
        transition={{ duration: 2.2, repeat: Infinity, delay: 0.7, ease: 'easeOut' }}
      >
        ♥
      </motion.span>

      <motion.div
        animate={anim.animate}
        transition={anim.transition}
        className="relative w-full h-full aspect-square max-w-[140px] max-h-[140px] overflow-hidden rounded-3xl border-2 border-white shadow-[0_10px_28px_rgba(var(--theme-rgb,244,63,94),0.22)] bg-[#fff7f8]"
      >
        <img
          src={src}
          alt=""
          loading="eager"
          draggable={false}
          className="w-full h-full object-cover select-none"
        />
      </motion.div>
    </div>
  )
}

function LoveCatsSticker() {
  return (
    <svg viewBox="0 0 180 140" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="ny-soft-glow" cx="50%" cy="55%" r="48%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
          <stop offset="65%" stopColor="#fda4af" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#fda4af" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ny-cream-cat" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fef2f2" />
        </linearGradient>
        <linearGradient id="ny-ginger-cat" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="100%" stopColor="#fdba74" />
        </linearGradient>
      </defs>

      <ellipse cx="90" cy="86" rx="76" ry="44" fill="url(#ny-soft-glow)" />
      <ellipse cx="90" cy="118" rx="52" ry="7" fill="#be123c" opacity="0.14" />

      <FloatingMiniHeart x={90} y={42} delay={0} scale={1.15} color="#f43f5e" />
      <FloatingMiniHeart x={72} y={50} delay={0.75} scale={0.75} color="#fb7185" />
      <FloatingMiniHeart x={108} y={50} delay={1.35} scale={0.8} color="#f59e0b" />
      <SparkleStar x={32} y={44} size={6} delay={0.2} />
      <SparkleStar x={148} y={42} size={6.5} delay={0.9} color="#fb7185" />

      <motion.g
        animate={{ rotate: [-2.5, 2.5, -2.5], x: [0, 1.8, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '62px 108px' }}
      >
        <motion.path
          d="M36 106 Q16 98 22 76"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="8"
          strokeLinecap="round"
          animate={{ d: ['M36 106 Q16 98 22 76', 'M36 106 Q14 86 28 70', 'M36 106 Q16 98 22 76'] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        />
        <ellipse cx="62" cy="99" rx="25" ry="20" fill="url(#ny-cream-cat)" stroke="#fecdd3" strokeWidth="2" />
        <path d="M40 72 L45 45 L62 56 L77 45 L83 72 C84 86 74 92 62 92 C49 92 39 86 40 72 Z" fill="url(#ny-cream-cat)" stroke="#fecdd3" strokeWidth="2" />
        <path d="M46 60 L48 49 L56 57 Z" fill="#fda4af" />
        <path d="M76 60 L74 49 L67 57 Z" fill="#fda4af" />
        <motion.path
          d="M49 71 Q53 67 57 71"
          fill="none"
          stroke="#4c1d24"
          strokeWidth="2.4"
          strokeLinecap="round"
          animate={{ scaleY: [1, 0.25, 1] }}
          transition={{ duration: 3.4, repeat: Infinity, repeatDelay: 1.8 }}
        />
        <path d="M67 71 Q71 67 75 71" fill="none" stroke="#4c1d24" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="48" cy="77" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.5" />
        <ellipse cx="75" cy="77" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.5" />
        <path d="M60 74 L62 76 L64 74 Z" fill="#fb7185" />
        <path d="M58 78 Q62 81 66 78" fill="none" stroke="#4c1d24" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="52" cy="115" rx="6" ry="4" fill="#fff" stroke="#fecdd3" strokeWidth="1.5" />
        <ellipse cx="72" cy="115" rx="6" ry="4" fill="#fff" stroke="#fecdd3" strokeWidth="1.5" />
      </motion.g>

      <motion.g
        animate={{ rotate: [2.5, -2.5, 2.5], x: [0, -1.8, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '118px 108px' }}
      >
        <motion.path
          d="M144 106 Q164 98 158 76"
          fill="none"
          stroke="#fb923c"
          strokeWidth="8"
          strokeLinecap="round"
          animate={{ d: ['M144 106 Q164 98 158 76', 'M144 106 Q166 86 152 70', 'M144 106 Q164 98 158 76'] }}
          transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
        />
        <ellipse cx="118" cy="99" rx="25" ry="20" fill="url(#ny-ginger-cat)" stroke="#fb923c" strokeWidth="2" />
        <path d="M97 72 L103 45 L118 56 L135 45 L140 72 C141 86 131 92 118 92 C106 92 96 86 97 72 Z" fill="url(#ny-ginger-cat)" stroke="#fb923c" strokeWidth="2" />
        <path d="M114 55 L114 61 M118 55 L118 63 M122 55 L122 61" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        <path d="M104 60 L106 49 L113 57 Z" fill="#fef3c7" />
        <path d="M134 60 L132 49 L125 57 Z" fill="#fef3c7" />
        <path d="M105 71 Q109 67 113 71" fill="none" stroke="#431407" strokeWidth="2.4" strokeLinecap="round" />
        <motion.path
          d="M123 71 Q127 67 131 71"
          fill="none"
          stroke="#431407"
          strokeWidth="2.4"
          strokeLinecap="round"
          animate={{ scaleY: [1, 0.25, 1] }}
          transition={{ duration: 3.8, repeat: Infinity, repeatDelay: 1.5 }}
        />
        <ellipse cx="105" cy="77" rx="5.5" ry="3.2" fill="#f43f5e" opacity="0.4" />
        <ellipse cx="132" cy="77" rx="5.5" ry="3.2" fill="#f43f5e" opacity="0.4" />
        <path d="M116 74 L118 76 L120 74 Z" fill="#e11d48" />
        <path d="M114 78 Q118 81 122 78" fill="none" stroke="#431407" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="108" cy="115" rx="6" ry="4" fill="#ffedd5" stroke="#fb923c" strokeWidth="1.5" />
        <ellipse cx="128" cy="115" rx="6" ry="4" fill="#ffedd5" stroke="#fb923c" strokeWidth="1.5" />
      </motion.g>
    </svg>
  )
}

function SparkleCatSticker() {
  return (
    <svg viewBox="0 0 160 140" className="w-full h-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="ny-sp-body" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#fff1f2" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="118" rx="34" ry="6" fill="#be123c" opacity="0.14" />
      <SparkleStar x={28} y={40} size={8} delay={0} color="#fbbf24" />
      <SparkleStar x={132} y={46} size={7} delay={0.6} color="#fb7185" />
      <SparkleStar x={122} y={96} size={5.5} delay={1.1} color="#fde047" />
      <SparkleStar x={38} y={92} size={5.5} delay={0.3} color="#fda4af" />

      <motion.g
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ellipse cx="80" cy="96" rx="28" ry="22" fill="url(#ny-sp-body)" stroke="#fecdd3" strokeWidth="2.2" />
        <motion.ellipse
          cx="52" cy="86" rx="8" ry="6" fill="#fff" stroke="#fecdd3" strokeWidth="2"
          animate={{ rotate: [-15, 20, -15] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '60px 90px' }}
        />
        <motion.ellipse
          cx="108" cy="86" rx="8" ry="6" fill="#fff" stroke="#fecdd3" strokeWidth="2"
          animate={{ rotate: [15, -20, 15] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '100px 90px' }}
        />
        <path d="M52 64 L57 32 L78 46 L102 46 L103 32 L108 64 C110 82 97 88 80 88 C63 88 50 82 52 64 Z" fill="url(#ny-sp-body)" stroke="#fecdd3" strokeWidth="2.2" />
        <path d="M59 51 L60 39 L70 48 Z" fill="#fda4af" />
        <path d="M101 51 L100 39 L90 48 Z" fill="#fda4af" />
        <circle cx="67" cy="64" r="7" fill="#3b0764" />
        <circle cx="93" cy="64" r="7" fill="#3b0764" />
        <motion.circle cx="65" cy="61.5" r="2.7" fill="#fff" animate={{ scale: [1, 1.35, 1] }} transition={{ duration: 1.4, repeat: Infinity }} />
        <circle cx="69" cy="66.5" r="1.4" fill="#fde047" />
        <motion.circle cx="91" cy="61.5" r="2.7" fill="#fff" animate={{ scale: [1, 1.35, 1] }} transition={{ duration: 1.4, repeat: Infinity, delay: 0.2 }} />
        <circle cx="95" cy="66.5" r="1.4" fill="#fde047" />
        <ellipse cx="58" cy="72" rx="6" ry="3.4" fill="#fb7185" opacity="0.55" />
        <ellipse cx="102" cy="72" rx="6" ry="3.4" fill="#fb7185" opacity="0.55" />
        <path d="M75 72 Q80 78 85 72 Z" fill="#fb7185" />
        <path d="M80 88 L71 84 L71 92 Z M80 88 L89 84 L89 92 Z" fill="#fbbf24" />
        <circle cx="80" cy="88" r="2.8" fill="#f59e0b" />
      </motion.g>
    </svg>
  )
}

function PartyCatSticker() {
  return (
    <svg viewBox="0 0 160 140" className="w-full h-full overflow-visible" aria-hidden="true">
      {[
        { x: 26, y: 40, c: '#fbbf24', d: 0 },
        { x: 130, y: 34, c: '#fb7185', d: 0.4 },
        { x: 140, y: 74, c: '#a78bfa', d: 0.8 },
        { x: 20, y: 80, c: '#34d399', d: 0.2 },
        { x: 112, y: 20, c: '#f43f5e', d: 1.1 },
      ].map((p, i) => (
        <motion.rect
          key={i}
          x={p.x}
          y={p.y}
          width="6"
          height="6"
          rx="1.5"
          fill={p.c}
          animate={{ y: [0, 14, 0], rotate: [0, 180, 360], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2.1, repeat: Infinity, delay: p.d, ease: 'easeInOut' }}
          style={{ transformOrigin: `${p.x + 3}px ${p.y + 3}px` }}
        />
      ))}

      <ellipse cx="80" cy="118" rx="34" ry="6" fill="#be123c" opacity="0.14" />

      <motion.g
        animate={{ rotate: [-5, 5, -5], y: [0, -5, 0] }}
        transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '80px 115px' }}
      >
        <ellipse cx="80" cy="98" rx="26" ry="20" fill="#fff7ed" stroke="#fdba74" strokeWidth="2.2" />
        <path d="M54 66 L59 38 L80 50 L101 38 L106 66 C107 82 96 89 80 89 C64 89 53 82 54 66 Z" fill="#fff7ed" stroke="#fdba74" strokeWidth="2.2" />
        <path d="M61 54 L62 43 L71 51 Z" fill="#fda4af" />
        <path d="M99 54 L98 43 L89 51 Z" fill="#fda4af" />
        <path d="M66 47 L80 12 L94 47 Z" fill="#f43f5e" stroke="#fbbf24" strokeWidth="2" />
        <path d="M71 34 L89 34 M74 24 L86 24" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
        <motion.circle
          cx="80" cy="11" r="5" fill="#fbbf24"
          animate={{ scale: [1, 1.3, 1] }}
          transition={{ duration: 0.9, repeat: Infinity }}
        />
        <path d="M64 66 Q69 60 74 66" fill="none" stroke="#431407" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M86 66 Q91 60 96 66" fill="none" stroke="#431407" strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="62" cy="73" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />
        <ellipse cx="98" cy="73" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />
        <motion.path
          d="M84 74 L112 70 L110 78 Z"
          fill="#fbbf24"
          stroke="#f59e0b"
          strokeWidth="1.5"
          animate={{ scaleX: [0.85, 1.25, 0.85] }}
          transition={{ duration: 0.8, repeat: Infinity }}
          style={{ transformOrigin: '84px 74px' }}
        />
      </motion.g>
    </svg>
  )
}

function HeartCatSticker() {
  return (
    <svg viewBox="0 0 160 140" className="w-full h-full overflow-visible" aria-hidden="true">
      <FloatingMiniHeart x={34} y={50} delay={0.1} scale={0.85} color="#fb7185" />
      <FloatingMiniHeart x={126} y={48} delay={0.9} scale={0.9} color="#fbbf24" />
      <ellipse cx="80" cy="118" rx="34" ry="6" fill="#be123c" opacity="0.14" />

      <motion.g
        animate={{ rotate: [-3, 3, -3] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '80px 115px' }}
      >
        <path d="M53 60 L58 30 L80 44 L102 30 L107 60 C108 77 96 84 80 84 C64 84 52 77 53 60 Z" fill="#fff" stroke="#fecdd3" strokeWidth="2.2" />
        <path d="M60 47 L61 36 L71 45 Z" fill="#fda4af" />
        <path d="M100 47 L99 36 L89 45 Z" fill="#fda4af" />
        <path d="M64 60 Q69 55 74 60" fill="none" stroke="#4c1d24" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M86 60 Q91 55 96 60" fill="none" stroke="#4c1d24" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="62" cy="67" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />
        <ellipse cx="98" cy="67" rx="5.5" ry="3.2" fill="#fb7185" opacity="0.55" />
        <path d="M77 65 Q80 68 83 65" fill="none" stroke="#4c1d24" strokeWidth="1.8" strokeLinecap="round" />

        <motion.path
          d="M80 116 C56 100 48 80 64 70 C73 65 78 72 80 76 C82 72 87 65 96 70 C112 80 104 100 80 116 Z"
          fill="#f43f5e"
          stroke="#fecdd3"
          strokeWidth="2"
          animate={{ scale: [1, 1.09, 1] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '80px 92px' }}
        />
        <ellipse cx="68" cy="79" rx="4" ry="2.2" fill="#fff" opacity="0.55" transform="rotate(-25 68 79)" />
        <ellipse cx="56" cy="92" rx="8" ry="6" fill="#fff" stroke="#fecdd3" strokeWidth="2" />
        <ellipse cx="104" cy="92" rx="8" ry="6" fill="#fff" stroke="#fecdd3" strokeWidth="2" />
      </motion.g>
    </svg>
  )
}

function LoveLetterSticker() {
  return (
    <svg viewBox="0 0 160 140" className="w-full h-full overflow-visible" aria-hidden="true">
      <FloatingMiniHeart x={80} y={54} delay={0} scale={1.25} color="#f43f5e" />
      <FloatingMiniHeart x={60} y={62} delay={0.7} scale={0.85} color="#fbbf24" />
      <FloatingMiniHeart x={102} y={60} delay={1.3} scale={0.9} color="#fb7185" />
      <SparkleStar x={32} y={48} size={6.5} delay={0.2} />
      <SparkleStar x={128} y={44} size={7} delay={0.8} color="#fb7185" />

      <ellipse cx="80" cy="116" rx="48" ry="7" fill="#be123c" opacity="0.14" />

      <motion.g
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <rect x="34" y="60" width="92" height="54" rx="10" fill="#fff1f2" stroke="#fda4af" strokeWidth="2.5" />
        <motion.rect
          x="44" y="48" width="72" height="44" rx="6" fill="#ffffff" stroke="#fde68a" strokeWidth="2"
          animate={{ y: [0, -12, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <path d="M34 62 L80 94 L126 62" fill="none" stroke="#fb7185" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M36 112 L68 86 M124 112 L92 86" stroke="#fda4af" strokeWidth="2" />
        <motion.circle
          cx="80" cy="90" r="11" fill="#f43f5e" stroke="#fde68a" strokeWidth="2"
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{ transformOrigin: '80px 90px' }}
        />
        <path d="M80 94 C73 89 72 84 76 83 C78 82.5 79.5 84 80 85.5 C80.5 84 82 82.5 84 83 C88 84 87 89 80 94 Z" fill="#fff" />
      </motion.g>
    </svg>
  )
}

function HeartsBurstSticker() {
  return (
    <svg viewBox="0 0 160 140" className="w-full h-full overflow-visible" aria-hidden="true">
      <SparkleStar x={30} y={36} size={9} delay={0} color="#fbbf24" />
      <SparkleStar x={130} y={32} size={8} delay={0.5} color="#fde047" />
      <SparkleStar x={128} y={96} size={7} delay={1.0} color="#fb7185" />
      <SparkleStar x={34} y={94} size={6.5} delay={0.3} color="#fda4af" />
      <FloatingMiniHeart x={50} y={50} delay={0.2} scale={0.95} color="#fbbf24" />
      <FloatingMiniHeart x={112} y={52} delay={0.9} scale={0.95} color="#fb7185" />

      <motion.g
        animate={{ scale: [1, 1.12, 1] }}
        transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '80px 72px' }}
      >
        <circle cx="80" cy="72" r="42" fill="#fda4af" opacity="0.2" />
        <path
          d="M80 106 C46 84 36 56 58 42 C70 35 77 45 80 51 C83 45 90 35 102 42 C124 56 114 84 80 106 Z"
          fill="#f43f5e"
          stroke="#fde68a"
          strokeWidth="3"
        />
        <ellipse cx="62" cy="54" rx="7" ry="3.5" fill="#fff" opacity="0.55" transform="rotate(-30 62 54)" />
      </motion.g>
    </svg>
  )
}

const IMAGE_STICKER_SRCS = {
  'mochi-kiss': '/stickers/mochi-kiss.jpg',
  'mochi-hug': '/stickers/mochi-hug.jpg',
  'mochi-gift': '/stickers/mochi-gift.jpg',
  'mochi-night': '/stickers/mochi-night.jpg',
}

export default function NewYearSticker({ type = 'mochi-kiss', className = 'w-32 h-32' }) {
  if (!type || type === 'none') return null

  return (
    <div className={`mx-auto flex items-center justify-center select-none pointer-events-none ${className}`}>
      {IMAGE_STICKER_SRCS[type] && (
        <AnimatedMochiSticker src={IMAGE_STICKER_SRCS[type]} type={type} />
      )}
      {type === 'love-cats' && <LoveCatsSticker />}
      {type === 'sparkle-cat' && <SparkleCatSticker />}
      {type === 'party-cat' && <PartyCatSticker />}
      {type === 'heart-cat' && <HeartCatSticker />}
      {type === 'love-letter' && <LoveLetterSticker />}
      {type === 'hearts-burst' && <HeartsBurstSticker />}
    </div>
  )
}
