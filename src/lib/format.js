// Money is stored in piasters (EGP x 100).
export function money(piasters, lang = 'ar') {
  const v = (piasters ?? 0) / 100
  return v.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export function dateTime(iso, lang = 'ar') {
  if (!iso) return ''
  return new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

export function day(iso, lang = 'ar') {
  if (!iso) return ''
  return new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric',
  })
}

export function todayCairo(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(d) // YYYY-MM-DD
}

// Counts in the interface language's digits, so a sentence never mixes ٥ and 5.
export function num(n, lang = 'ar') {
  return Number(n ?? 0).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')
}

// Years and other identifiers: interface digits, no thousands separator (٢٠٢٦, not ٢٬٠٢٦).
export function plain(n, lang = 'ar') {
  return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { useGrouping: false }).format(n ?? 0)
}
