import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Splits text (or an array of styled text segments) into individual word units
 * and reveals each word sequentially on scroll using GSAP + ScrollTrigger.
 */
export function WordReveal({
  as: Tag = 'div',
  text = '',
  segments = null,
  className = '',
  stagger = 0.045,
  duration = 0.65,
  delay = 0,
  yPercent = 105,
  start = 'top 88%',
  scrub = false,
  once = false,
}) {
  const containerRef = useRef(null);

  const normalizedSegments = segments
    ? segments
    : [{ text: String(text), className: '' }];

  const plainText = normalizedSegments.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const words = el.querySelectorAll('.gsap-word-inner');
    if (!words.length) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (scrub) {
        gsap.fromTo(
          words,
          { opacity: 0.18, yPercent: 28 },
          {
            opacity: 1,
            yPercent: 0,
            stagger: 0.08,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 85%',
              end: 'bottom 55%',
              scrub: 0.6,
            },
          }
        );
      } else {
        gsap.fromTo(
          words,
          {
            yPercent,
            opacity: 0,
          },
          {
            yPercent: 0,
            opacity: 1,
            duration,
            delay,
            stagger,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start,
              toggleActions: once ? 'play none none none' : 'play none none reverse',
            },
          }
        );
      }
    });

    return () => {
      mm.revert();
    };
  }, [plainText, stagger, duration, delay, yPercent, start, scrub, once]);

  let wordKey = 0;

  return (
    <Tag ref={containerRef} className={className}>
      <span className="sr-only">{plainText}</span>
      <span aria-hidden="true">
        {normalizedSegments.map((segment, segIdx) => {
          const rawWords = segment.text.split(/(\s+)/);
          return (
            <React.Fragment key={segIdx}>
              {rawWords.map((token) => {
                if (/^\s+$/.test(token)) {
                  return <React.Fragment key={`ws-${wordKey++}`}> </React.Fragment>;
                }
                if (!token) return null;
                const currentKey = wordKey++;
                return (
                  <span
                    key={`w-${currentKey}`}
                    className="inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em]"
                  >
                    <span
                      className={`gsap-word-inner inline-block will-change-transform ${segment.className || ''}`}
                    >
                      {token}
                    </span>
                  </span>
                );
              })}
            </React.Fragment>
          );
        })}
      </span>
    </Tag>
  );
}

/**
 * Animates a group of cards / blocks with a physical 3D spring entrance on scroll
 * using GSAP + ScrollTrigger (`opacity`, `y`, `scale`, `rotateX` on compositor).
 */
export function ScrollStaggerGroup({
  as: Tag = 'div',
  className = '',
  selector = ':scope > *',
  stagger = 0.09,
  y = 40,
  scale = 0.94,
  rotateX = 7,
  duration = 0.78,
  start = 'top 86%',
  children,
  ...rest
}) {
  const groupRef = useRef(null);

  useEffect(() => {
    const el = groupRef.current;
    if (!el) return;

    const items = el.querySelectorAll(selector);
    if (!items.length) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        items,
        {
          opacity: 0,
          y,
          scale,
          rotateX,
          transformPerspective: 900,
          transformOrigin: '50% 100%',
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          rotateX: 0,
          duration,
          stagger,
          ease: 'back.out(1.28)',
          clearProps: 'rotateX,transformPerspective,transformOrigin',
          scrollTrigger: {
            trigger: el,
            start,
            toggleActions: 'play none none reverse',
          },
        }
      );
    });

    return () => {
      mm.revert();
    };
  }, [selector, stagger, y, scale, rotateX, duration, start]);

  return (
    <Tag ref={groupRef} className={className} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * Interactive card wrapper providing:
 * 1. Radial cursor spotlight tracking (`--spot-x`, `--spot-y`)
 * 2. Smooth GSAP `quickTo` 3D micro-tilt on pointer hover (when `tilt` is enabled
 *    and the user does not prefer reduced motion)
 * 3. Spring lift, press scale, and keyboard focus-visible ring via `.motion-card` CSS
 */
export function MotionCard({
  as: Tag = 'div',
  className = '',
  tilt = true,
  maxTilt = 3.5,
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}) {
  const cardRef = useRef(null);
  const quickRotateX = useRef(null);
  const quickRotateY = useRef(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !tilt) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference) and (hover: hover)', () => {
      gsap.set(el, { transformPerspective: 900 });
      quickRotateX.current = gsap.quickTo(el, 'rotateX', {
        duration: 0.35,
        ease: 'power2.out',
      });
      quickRotateY.current = gsap.quickTo(el, 'rotateY', {
        duration: 0.35,
        ease: 'power2.out',
      });
    });

    return () => {
      quickRotateX.current = null;
      quickRotateY.current = null;
      mm.revert();
    };
  }, [tilt]);

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') {
      if (onPointerMove) onPointerMove(e);
      return;
    }
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      el.style.setProperty('--spot-x', `${x}px`);
      el.style.setProperty('--spot-y', `${y}px`);

      if (tilt && quickRotateX.current && quickRotateY.current) {
        const normX = (x / rect.width - 0.5) * 2;
        const normY = (y / rect.height - 0.5) * 2;
        quickRotateX.current(-normY * maxTilt);
        quickRotateY.current(normX * maxTilt);
      }
    }
    if (onPointerMove) onPointerMove(e);
  };

  const handlePointerLeave = (e) => {
    if (tilt && quickRotateX.current && quickRotateY.current) {
      quickRotateX.current(0);
      quickRotateY.current(0);
    }
    if (onPointerLeave) onPointerLeave(e);
  };

  return (
    <Tag
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`motion-card will-change-transform ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
