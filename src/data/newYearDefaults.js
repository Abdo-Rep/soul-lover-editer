export const NEW_YEAR_STICKERS = [
  { id: 'mochi-kiss', label: 'قطتين بيبوسوا بعض', kind: 'image', src: '/stickers/mochi-kiss.png' },
  { id: 'mochi-hug', label: 'قطتين بقلب كبير', kind: 'image', src: '/stickers/mochi-hug.png' },
  { id: 'mochi-gift', label: 'قطة في علبة هدية', kind: 'image', src: '/stickers/mochi-gift.png' },
  { id: 'mochi-night', label: 'قطتين مع ألعاب نارية', kind: 'image', src: '/stickers/mochi-night.png' },
  { id: 'love-cats', label: 'قطتين كرتون', kind: 'svg' },
  { id: 'sparkle-cat', label: 'قطة بعيون بتلمع', kind: 'svg' },
  { id: 'party-cat', label: 'قطة الحفلة', kind: 'svg' },
  { id: 'heart-cat', label: 'قطة حاضنة قلب', kind: 'svg' },
  { id: 'love-letter', label: 'جواب حب بيفتح', kind: 'svg' },
  { id: 'hearts-burst', label: 'قلوب وشرارات', kind: 'svg' },
  { id: 'none', label: 'بدون استيكر', kind: 'none' },
]

export const NEW_YEAR_INTRO_VIDEOS = [
  { id: '2027-26', label: 'فيديو البيبي سانتا', src: '/2027-26.mp4' },
  { id: 'none', label: 'بدون فيديو (دخلة القلوب)', src: '' },
]

export function getIntroVideoSrc(videoId) {
  const match = NEW_YEAR_INTRO_VIDEOS.find((v) => v.id === videoId)
  return match?.src || ''
}

export const DEFAULT_NEW_YEAR = {
  enabled: true,
  introVideo: '2027-26',
  title: 'كل سنة وإنتِ في قلبي ♥',
  message:
    'سنة عدّت بحلوها ومرّها، وإنتِ أحلى حاجة حصلت فيها… والسنة دي مش عايز منها غير حاجة واحدة: نفضل سوا، ضحكة ورا ضحكة وحكاية متخلصش ♥',
  buttonText: 'يلا نبدأ 2027 سوا ♥',
  sticker: 'mochi-kiss',
}

export const NEW_YEAR_PRESETS = [
  {
    id: 'romantic',
    label: 'رومانسي وهادي',
    title: 'كل سنة وإنتِ في قلبي ♥',
    message:
      'سنة عدّت بحلوها ومرّها، وإنتِ أحلى حاجة حصلت فيها… والسنة دي مش عايز منها غير حاجة واحدة: نفضل سوا، ضحكة ورا ضحكة وحكاية متخلصش ♥',
    buttonText: 'يلا نبدأ 2027 سوا ♥',
  },
  {
    id: 'playful',
    label: 'دلع وشقاوة مصرية',
    title: 'كل سنة وإنتِ مجنناني 😂♥',
    message:
      'آلو أيوه يا 2027… هاتي معاكِ ضحكتنا وخروجاتنا وحضننا، وسيبي كل النكد عند 2026! كل سنة وإنتِ أحلى صدفة وأحلى جنون في حياتي ♥',
    buttonText: 'ادخلي شوفي المفاجأة ♥',
  },
  {
    id: 'deep',
    label: 'كلام من القلب',
    title: 'إنتِ بيتي في الدنيا دي ♥',
    message:
      'عارفة إيه أكتر حاجة في بالي وأنا داخل السنة الجديدة؟ إني لقيت الأمان والضحكة اللي بجد جنبك… ربنا يخليكِ ليا ونكمّل كل السنين اللي جاية سوا ♥',
    buttonText: 'كمّل رحلتنا ♥',
  },
  {
    id: 'dreams',
    label: 'أحلامنا سوا',
    title: 'السنة دي بتاعتنا إحنا ♥',
    message:
      '2026 كانت حلوة عشانك… و2027 هتبقى أحلى بكتير عشان لسه في صور وذكريات وأماكن كتير مستنيانا نعيشها وإيدينا في إيد بعض ♥',
    buttonText: 'يلا نعيشها سوا ♥',
  },
]

export function normalizeNewYear(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_NEW_YEAR }
  }
  const validStickerIds = new Set(NEW_YEAR_STICKERS.map((s) => s.id))
  const validVideoIds = new Set(NEW_YEAR_INTRO_VIDEOS.map((v) => v.id))
  return {
    enabled: raw.enabled !== false,
    introVideo: validVideoIds.has(raw.introVideo) ? raw.introVideo : DEFAULT_NEW_YEAR.introVideo,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : DEFAULT_NEW_YEAR.title,
    message: typeof raw.message === 'string' && raw.message.trim() ? raw.message : DEFAULT_NEW_YEAR.message,
    buttonText: typeof raw.buttonText === 'string' && raw.buttonText.trim() ? raw.buttonText : DEFAULT_NEW_YEAR.buttonText,
    sticker: validStickerIds.has(raw.sticker) ? raw.sticker : DEFAULT_NEW_YEAR.sticker,
  }
}
