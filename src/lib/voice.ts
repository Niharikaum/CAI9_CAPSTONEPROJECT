export type AppLanguage = 'en' | 'hi' | 'ta' | 'kn'

export interface VoiceSettings {
  enabled: boolean
  language: AppLanguage
  rate: number
  volume: number
}

const LS_KEY = 'rn_voice_settings'

export const defaultVoiceSettings: VoiceSettings = {
  enabled: false,
  language: 'en',
  rate: 1,
  volume: 1,
}

export function getVoiceSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return defaultVoiceSettings
    return { ...defaultVoiceSettings, ...(JSON.parse(raw) as Partial<VoiceSettings>) }
  } catch (err) {
    return defaultVoiceSettings
  }
}

export function setVoiceSettings(s: Partial<VoiceSettings>) {
  const prev = getVoiceSettings()
  const next = { ...prev, ...s }
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(next))
  } catch (err) {
    // ignore
  }
  return next
}

function mapLangCode(appLang: AppLanguage) {
  // requested mapping: en -> en-US, hi -> hi, ta -> ta, kn -> kn
  switch (appLang) {
    case 'en': return 'en-US'
    case 'hi': return 'hi'
    case 'ta': return 'ta'
    case 'kn': return 'kn'
    default: return 'en-US'
  }
}

export function speak(text: string, opts?: { lang?: AppLanguage; rate?: number; volume?: number }) {
  if (typeof window === 'undefined') return
  const settings = getVoiceSettings()
  if (!settings.enabled) return

  const lang = opts?.lang ?? settings.language
  const rate = opts?.rate ?? settings.rate
  const volume = opts?.volume ?? settings.volume

  try {
    const synth = window.speechSynthesis
    if (!synth) return
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = mapLangCode(lang)
    u.rate = rate
    u.volume = volume
    synth.speak(u)
  } catch (err) {
    // ignore
  }
}

export function enableVoice(enabled: boolean) {
  setVoiceSettings({ enabled })
}

export function setLanguage(lang: AppLanguage) {
  setVoiceSettings({ language: lang })
}

export function setRate(rate: number) {
  setVoiceSettings({ rate })
}

export function setVolume(volume: number) {
  setVoiceSettings({ volume })
}
