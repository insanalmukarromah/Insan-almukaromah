import React, { useEffect, useRef, useState } from 'react';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: 'item' | 'media' | 'divider';
  delayMs?: 0 | 100 | 200 | 300 | 400;
  className?: string;
}

const DELAY_CLASS: Record<number, string> = {
  0: '',
  100: 'delay-100',
  200: 'delay-200',
  300: 'delay-300',
  400: 'delay-400',
};

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'item',
  delayMs = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -50px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const baseClass =
    variant === 'media'
      ? 'reveal-media'
      : variant === 'divider'
      ? 'reveal-divider'
      : 'reveal-item';

  return (
    <div
      ref={ref}
      className={`${baseClass} ${DELAY_CLASS[delayMs] ?? ''} ${
        visible ? 'is-visible' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
