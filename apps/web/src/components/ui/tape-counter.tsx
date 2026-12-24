import type { CSSProperties } from 'react'

const DIGITS = '0123456789'.split('')

export function TapeCounter({
  value,
  places = 3,
}: Readonly<{ value: number; places?: number }>) {
  return (
    <span aria-hidden className="tape-counter">
      {String(value)
        .padStart(places, '0')
        .split('')
        .map((digit, index, all) => (
          <span key={all.length - index} className="tape-counter-window">
            <span
              className="tape-counter-wheel"
              style={{ '--digit': digit } as CSSProperties}
            >
              {DIGITS.map((mark) => (
                <span key={mark}>{mark}</span>
              ))}
            </span>
          </span>
        ))}
    </span>
  )
}
