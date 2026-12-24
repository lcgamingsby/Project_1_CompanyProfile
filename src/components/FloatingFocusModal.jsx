import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import gsap from 'gsap';

let openModalCount = 0;
let previousBodyOverflow = '';

const CLOSE_ANIMATION_MS = 220;
const OPEN_ANIMATION_DELAY_S = 0.24;

function collectModalAnimatedItems(containerEl) {
  if (!containerEl) return [];
  const formEl = containerEl.querySelector('form') || containerEl;
  const directChildren = Array.from(formEl.children).filter(
    (el) => el instanceof HTMLElement && el.offsetParent !== null
  );

  const items = [];
  directChildren.forEach((child) => {
    const className = typeof child.className === 'string' ? child.className : '';
    const isGridRow = /\bgrid\b/.test(className);
    if (isGridRow && child.children.length > 0) {
      const subItems = Array.from(child.children).filter(
        (sub) => sub instanceof HTMLElement && sub.offsetParent !== null
      );
      if (subItems.length > 0) {
        items.push(...subItems);
        return;
      }
    }
    items.push(child);
  });

  return items;
}

export function FloatingFocusModal({
  open,
  onClose,
  title,
  subtitle = '',
  maxWidth = 'max-w-3xl',
  children,
}) {
  const [shouldRender, setShouldRender] = useState(open);
  const [isClosing, setIsClosing] = useState(false);
  const onCloseRef = useRef(onClose);
  const closeTimerRef = useRef(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (open) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setShouldRender(true);
      setIsClosing(false);
      return undefined;
    }

    if (shouldRender) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setShouldRender(false);
        setIsClosing(false);
        return undefined;
      }
      setIsClosing(true);
      closeTimerRef.current = setTimeout(() => {
        setShouldRender(false);
        setIsClosing(false);
        closeTimerRef.current = null;
      }, CLOSE_ANIMATION_MS);
    }

    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [open, shouldRender]);

  useEffect(() => {
    if (!shouldRender || isClosing || typeof document === 'undefined') return undefined;
    const bodyEl = bodyRef.current;
    if (!bodyEl) return undefined;

    const items = collectModalAnimatedItems(bodyEl);
    if (!items.length) return undefined;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const leadItems = items.slice(0, 16);
      const restItems = items.slice(16);

      gsap.set(items, {
        opacity: 0,
        y: 26,
        scale: 0.94,
        rotateX: 7,
        transformPerspective: 900,
        transformOrigin: '50% 100%',
      });

      gsap.to(leadItems, {
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        duration: 0.56,
        stagger: 0.045,
        delay: OPEN_ANIMATION_DELAY_S,
        ease: 'back.out(1.28)',
        clearProps: 'transform,opacity,transformPerspective,transformOrigin',
      });

      if (restItems.length > 0) {
        gsap.to(restItems, {
          opacity: 1,
          y: 0,
          scale: 1,
          rotateX: 0,
          duration: 0.5,
          stagger: 0.02,
          delay: OPEN_ANIMATION_DELAY_S + 0.52,
          ease: 'back.out(1.28)',
          clearProps: 'transform,opacity,transformPerspective,transformOrigin',
        });
      }
    });

    return () => {
      mm.revert();
    };
  }, [shouldRender, isClosing]);

  useEffect(() => {
    if (!shouldRender || typeof document === 'undefined') return undefined;

    if (openModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalCount += 1;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onCloseRef.current) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [shouldRender]);

  if (!shouldRender || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`floating-focus-backdrop ${isClosing ? 'is-closing' : 'is-opening'} fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-5`}
    >
      <div
        className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm"
        aria-hidden="true"
        onClick={() => onCloseRef.current?.()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`floating-focus-window ${isClosing ? 'is-closing' : 'is-opening'} relative z-10 w-full ${maxWidth} max-h-[90svh] flex flex-col rounded-3xl bg-white text-slate-900 border border-slate-200/90 shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 bg-white/95 shrink-0">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-800 leading-snug">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current?.()}
            aria-label={`Tutup ${title}`}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div ref={bodyRef} className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
