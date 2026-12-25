'use client'

import { motion, useReducedMotion } from 'motion/react'
import Balancer from 'react-wrap-balancer'
import { Cta } from './hero-04-utils/cta'
import { ArtCollage } from './hero-04-utils/art-collage'

export function Hero04({
  title,
  titleLine2,
  description,
  washImage,
  primaryImage,
  secondaryImage,
  primaryAlt = '',
  secondaryAlt = '',
  animation = 'none',
  primaryCTA,
  secondaryCTA,
  variant = 'standard',
}) {
  const reduce = useReducedMotion()
  const animate = animation === 'subtle' && !reduce

  return (
    <section className={`hero04 hero04-${variant}`} id="top">
      {washImage && <div className="hero04-wash" aria-hidden="true"><img src={washImage} alt="" /></div>}
      <motion.div
        className="hero04-inner"
        initial={animate ? 'hidden' : false}
        whileInView={animate ? 'visible' : undefined}
        viewport={{ once: true, margin: '-80px' }}
        variants={{ visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } } }}
      >
        <motion.div className="hero04-copy" variants={animate ? { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } } : undefined}>
          <span className="eyebrow"><span className="eyebrow-dot" /> GOOD FINDS, CLOSE TO HOME</span>
          <h1><Balancer>{title}</Balancer>{titleLine2 && <><br /><Balancer>{titleLine2}</Balancer></>}</h1>
          <p><Balancer>{description}</Balancer></p>
          <div className="hero04-actions">
            {primaryCTA?.ctaEnabled && <Cta cta={primaryCTA} />}
            {secondaryCTA?.ctaEnabled && <Cta cta={secondaryCTA} />}
          </div>
          <div className="hero-proof"><span className="proof-avatars"><i>J</i><i>M</i><i>A</i></span><span>A little more local. A lot more useful.</span></div>
        </motion.div>
        <motion.div className="hero04-media" variants={animate ? { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.6 } } } : undefined}>
          <ArtCollage primaryImage={primaryImage} secondaryImage={secondaryImage} primaryAlt={primaryAlt} secondaryAlt={secondaryAlt} />
        </motion.div>
      </motion.div>
    </section>
  )
}

export default Hero04
