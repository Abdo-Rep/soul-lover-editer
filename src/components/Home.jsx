import { startTransition, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { config } from '../data/config'
import { useAuth } from '../hooks/useAuth'
import { useMusic } from '../context/MusicContext'
import { getScreenMotion } from '../utils/motion'
import { useContent } from '../context/ContentContext'
import { getIntroVideoSrc } from '../data/newYearDefaults'
import CountdownPage from '../pages/CountdownPage'
import Enter from '../pages/Enter'
import Final from '../pages/Final'
import Gallery from '../pages/Gallery'
import NotFound from '../pages/NotFound'
import Story from '../pages/Story'
import Welcome from '../pages/Welcome'
import HeartExplosionTransition from './HeartExplosionTransition'
import LoveTransition from './LoveTransition'
import NewYearGreeting from './NewYearGreeting'
import NewYearVideoIntro from './NewYearVideoIntro'
import RomanticShell from './RomanticShell'
import Wishlist from './Wishlist'

const STEPS = ['enter', 'welcome', 'story', 'countdowns', 'wishlist', 'final']
const { skipIntroKey } = config.auth
const screenMotion = getScreenMotion()

const PREVIOUS_STEP = {
  story: 'welcome',
  countdowns: 'story',
  wishlist: 'countdowns',
  final: 'wishlist',
}

function shouldSkipLoginIntro() {
  return sessionStorage.getItem(skipIntroKey) === 'true'
}

function getNewYearSeenKey() {
  if (typeof window === 'undefined') return 'soulove-ny2027-seen'
  const parts = window.location.pathname.split('/').filter(Boolean)
  const slug = parts[0] && parts[0] !== 'soulove-admin' && parts[0] !== 'api' && parts[0] !== 'dashboard' ? parts[0] : ''
  return slug ? `soulove-ny2027-seen-${slug}` : 'soulove-ny2027-seen'
}

function hasSeenNewYear() {
  try {
    return sessionStorage.getItem(getNewYearSeenKey()) === 'true'
  } catch {
    return false
  }
}

export default function Home() {
  const { siteNotFound, content } = useContent()
  const { isAuthenticated, login } = useAuth()
  const { requestMusicStart, playMusic } = useMusic()
  const [step, setStep] = useState(() => (isAuthenticated ? 'welcome' : 'enter'))
  const [loginOverlay, setLoginOverlay] = useState(false)
  const [showVideoIntro, setShowVideoIntro] = useState(false)
  const [showNewYearGreeting, setShowNewYearGreeting] = useState(false)
  const introVideoSrc = content?.newYear?.enabled !== false
    ? getIntroVideoSrc(content?.newYear?.introVideo ?? '2027-26')
    : ''
  const [welcomeFadeDone, setWelcomeFadeDone] = useState(false)
  const [explosionTarget, setExplosionTarget] = useState(null)
  const [pageFadeTick, setPageFadeTick] = useState(0)
  const [showWishlist, setShowWishlist] = useState(false)
  const [showGallery, setShowGallery] = useState(false)
  const pendingStepRef = useRef(null)

  const isTransitioning = loginOverlay || showVideoIntro || explosionTarget !== null

  const canGoBack =
    isAuthenticated && Boolean(PREVIOUS_STEP[step]) && !isTransitioning

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [step, showWishlist, showGallery])

  const triggerPageFade = useCallback(() => {
    setPageFadeTick((tick) => tick + 1)
  }, [])

  const goTo = useCallback((nextStep, withFade = true) => {
    if (!STEPS.includes(nextStep) || nextStep === step) return
    setStep(nextStep)
    if (withFade) triggerPageFade()
  }, [step, triggerPageFade])

  const navigateWithExplosion = useCallback((nextStep) => {
    if (nextStep === step || !STEPS.includes(nextStep)) return
    goTo(nextStep)
  }, [goTo, step])

  const handleBack = useCallback(() => {
    const previous = PREVIOUS_STEP[step]
    if (previous) navigateWithExplosion(previous)
  }, [navigateWithExplosion, step])

  const handleGalleryToggle = useCallback(() => {
    setShowGallery((prev) => !prev)
    setShowWishlist(false)
  }, [])

  const handleLogin = useCallback(() => {
    if (shouldSkipLoginIntro()) {
      sessionStorage.removeItem(skipIntroKey)
      login()
      requestMusicStart()
      void playMusic()
      goTo('welcome')
      return
    }

    // If New Year video intro is enabled, play video FIRST with its own magical SFX,
    // then transition seamlessly into Welcome + Greeting card + background music!
    if (introVideoSrc) {
      login()
      setStep('welcome')
      setShowVideoIntro(true)
      return
    }

    setWelcomeFadeDone(false)
    login()
    requestMusicStart()
    void playMusic()
    setLoginOverlay(true)
  }, [goTo, login, requestMusicStart, playMusic, introVideoSrc])

  const handleVideoIntroComplete = useCallback(() => {
    setShowVideoIntro(false)
    requestMusicStart()
    void playMusic()
    if (content?.newYear?.enabled !== false && !hasSeenNewYear()) {
      setShowNewYearGreeting(true)
    }
  }, [content?.newYear?.enabled, requestMusicStart, playMusic])

  const handleLoveCovered = useCallback(() => {
    startTransition(() => {
      setStep('welcome')
      triggerPageFade()
      setWelcomeFadeDone(true)
    })
  }, [triggerPageFade])

  const handleLoveComplete = useCallback(() => {
    setLoginOverlay(false)
    setWelcomeFadeDone(false)
    if (content?.newYear?.enabled !== false && !hasSeenNewYear()) {
      setShowNewYearGreeting(true)
    }
  }, [content?.newYear?.enabled])

  const handleCloseNewYear = useCallback(() => {
    try {
      sessionStorage.setItem(getNewYearSeenKey(), 'true')
    } catch {}
    setShowNewYearGreeting(false)
    requestMusicStart()
    void playMusic()
  }, [requestMusicStart, playMusic])

  const handleExplosionSwap = useCallback(() => {
    const nextStep = pendingStepRef.current
    if (nextStep) {
      startTransition(() => {
        setStep(nextStep)
        triggerPageFade()
      })
    }
  }, [triggerPageFade])

  const handleExplosionComplete = useCallback(() => {
    pendingStepRef.current = null
    setExplosionTarget(null)
  }, [])

  const renderStep = (key) => {
    switch (key) {
      case 'enter':
        return loginOverlay ? null : <Enter onLogin={handleLogin} />
      case 'welcome':
        return <Welcome onNext={() => navigateWithExplosion('story')} />
      case 'story':
        return <Story onNext={() => navigateWithExplosion('countdowns')} />
      case 'countdowns':
        return <CountdownPage onNext={() => navigateWithExplosion('wishlist')} />
      case 'wishlist':
        return <Wishlist onNext={() => navigateWithExplosion('final')} />
      case 'final':
        return <Final />
      default:
        return null
    }
  }

  const showMusic =
    isAuthenticated &&
    !showVideoIntro &&
    (step !== 'enter' || loginOverlay)

  const pageFadeClass = 'screen-fade-in'

  if (siteNotFound || !content) {
    return <NotFound />
  }

  return (
    <RomanticShell
      showMusic={showMusic}
      showBack={(showWishlist || showGallery) ? false : canGoBack}
      onBack={handleBack}
      showGalleryToggle={isAuthenticated && (step !== 'enter' || loginOverlay)}
      onGalleryToggle={handleGalleryToggle}
      isGalleryOpen={showGallery}
      showNavMenu={isAuthenticated && (step !== 'enter' || loginOverlay)}
      currentStep={step}
      onNavigate={(targetStep) => {
        setShowGallery(false)
        setShowWishlist(false)
        goTo(targetStep)
      }}
    >
      <AnimatePresence mode="wait">
        {showWishlist ? (
          <motion.div
            key="wishlist-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="w-full flex-1 flex flex-col justify-start"
          >
            <Wishlist />
          </motion.div>
        ) : showGallery ? (
          <motion.div
            key="gallery-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="w-full flex-1 flex flex-col justify-start"
          >
            <Gallery onNext={() => setShowGallery(false)} showNext={false} />
          </motion.div>
        ) : (
          <motion.div
            key={`${step}-${pageFadeTick}`}
            className={`flow-screen ${pageFadeClass}`.trim()}
            style={{
              '--screen-y': `${screenMotion.y}px`,
              '--screen-fade-in': `${screenMotion.fadeIn}ms`,
            }}
          >
            {renderStep(step)}
          </motion.div>
        )}
      </AnimatePresence>

      {loginOverlay ? (
        <LoveTransition
          onCovered={handleLoveCovered}
          onComplete={handleLoveComplete}
          canExit={welcomeFadeDone}
        />
      ) : null}

      {explosionTarget ? (
        <HeartExplosionTransition
          onSwap={handleExplosionSwap}
          onComplete={handleExplosionComplete}
        />
      ) : null}

      <NewYearVideoIntro
        isOpen={showVideoIntro}
        src={introVideoSrc}
        onComplete={handleVideoIntroComplete}
      />

      <NewYearGreeting
        isOpen={showNewYearGreeting}
        config={content?.newYear}
        primaryColor={content?.appearance?.primaryColor || '#fb7185'}
        onClose={handleCloseNewYear}
      />
    </RomanticShell>
  )
}
