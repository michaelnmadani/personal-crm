import { useState } from 'react'
import { initials } from '../lib/utils'

const HUES = [210, 260, 300, 340, 20, 60, 100, 140, 180]
const SIZES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-24 h-24 text-3xl',
  '2xl': 'w-32 h-32 text-4xl',
}

/**
 * A person's photo, or their initials. Photos come from signed storage links
 * and can take a moment, so the initials show at once and the photo fades in
 * over them when it arrives — or never replaces them, if it fails to load.
 */
export function Avatar({
  contact,
  size = 'md',
  src,
}: {
  contact: { first_name: string; last_name?: string | null }
  size?: keyof typeof SIZES
  src?: string | null
}) {
  const [loaded, setLoaded] = useState<string | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const cls = SIZES[size]
  const text = initials(contact).toUpperCase()
  const hue = HUES[(text.charCodeAt(0) + (text.charCodeAt(1) || 0)) % HUES.length]
  const showPhoto = !!src && failed !== src
  return (
    <div
      className={`${cls} relative rounded-full grid place-items-center font-semibold shrink-0 text-white overflow-hidden`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 60% 45%), hsl(${hue + 40} 60% 35%))` }}
    >
      <span aria-hidden={showPhoto && loaded === src}>{text}</span>
      {showPhoto && (
        <img
          src={src}
          alt=""
          onLoad={() => setLoaded(src)}
          onError={() => setFailed(src)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${loaded === src ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  )
}
