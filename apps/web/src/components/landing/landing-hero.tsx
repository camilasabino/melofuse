import { Cassette } from '@/components/brand/cassette'
import { useT } from '@/i18n/use-t'

export function LandingHero() {
  const t = useT()

  return (
    <div className="landing-hero">
      <Cassette
        label="foam"
        rightReelShare={0.22}
        turning
        className="landing-cassette"
      >
        <h1 className="landing-tagline">{t('brand.tagline')}</h1>
      </Cassette>
    </div>
  )
}
