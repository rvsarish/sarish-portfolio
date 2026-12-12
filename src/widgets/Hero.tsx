import { Suspense, lazy, useRef, useState } from 'react';
import { siteContent } from '../data/data';
import type * as React from 'react';
import { useReducedMotion } from '../shared/hooks';
import { Icon, ExternalLink } from '../shared/ui';

// The compass is a large Canvas-2D module; splitting it out of the critical
// bundle keeps the first paint small. It mounts on idle, and renders a
// static placeholder shape until ready.
const PrincipleCompass = lazy(() => import('../shared/PrincipleCompass'));

const workingPrinciples = siteContent.principles;

interface DragState {
  id: number;
  x: number;
  y: number;
  rotationX: number;
  rotationY: number;
  distance: number;
}

export function Hero() {
  const rotation = useRef({ x: 0.18, y: -0.35 });
  const drag = useRef<DragState | null>(null);
  const sceneShell = useRef<HTMLDivElement>(null);
  const [pulse, setPulse] = useState(0);
  const [interacting, setInteracting] = useState(false);
  const reducedMotion = useReducedMotion();

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest('button, a')) return;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      rotationX: rotation.current.x,
      rotationY: rotation.current.y,
      distance: 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setInteracting(true);
  };

  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || !drag.current || drag.current.id !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current.distance = Math.max(drag.current.distance, Math.hypot(dx, dy));
    rotation.current.y = drag.current.rotationY + dx * 0.006;
    rotation.current.x = Math.max(-0.8, Math.min(0.8, drag.current.rotationX + dy * 0.004));
  };

  const endInteraction = (event: React.PointerEvent<HTMLDivElement>, allowPulse: boolean) => {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    if (allowPulse && drag.current.distance < 9) setPulse((value) => value + 1);
    drag.current = null;
    setInteracting(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const pointerUp = (event: React.PointerEvent<HTMLDivElement>) => endInteraction(event, true);
  const pointerCancel = (event: React.PointerEvent<HTMLDivElement>) => endInteraction(event, false);

  const sceneKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
      event.preventDefault();
      setPulse((value) => value + 1);
      return;
    }
    if (reducedMotion || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') rotation.current.y -= 0.14;
    if (event.key === 'ArrowRight') rotation.current.y += 0.14;
    if (event.key === 'ArrowUp') rotation.current.x = Math.max(-0.8, rotation.current.x - 0.1);
    if (event.key === 'ArrowDown') rotation.current.x = Math.min(0.8, rotation.current.x + 0.1);
  };

  return (
    <section className="hero" id="top">
      <div className="hero-ambient ambient-one" />
      <div className="hero-ambient ambient-two" />
      <div className="hero-copy" data-reveal>
        <div className="eyebrow"><span className="status-dot" /> {siteContent.hero.eyebrow}</div>
        <h1>{siteContent.hero.heading}<br /><em>{siteContent.hero.headingEmphasis}</em></h1>
        <p className="hero-description">
          {siteContent.hero.introductionLead} <strong>{siteContent.profile.name}</strong>{siteContent.hero.introductionSuffix}
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href="#experience">
            {siteContent.hero.primaryAction} <Icon name="arrow" size={18} />
          </a>
          <ExternalLink className="text-link" href={siteContent.links.github.url} icon="github">
            {siteContent.links.github.label}
          </ExternalLink>
        </div>
      </div>

      <div
        ref={sceneShell}
        className={`scene-shell is-visible ${interacting ? 'is-interacting' : ''}`}
        tabIndex={0}
        role="group"
        aria-label={reducedMotion ? siteContent.hero.compass.reducedMotionShellLabel : siteContent.hero.compass.ariaLabel}
        onKeyDown={sceneKeyDown}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerCancel}
        onLostPointerCapture={pointerCancel}
        data-reveal
      >
        <div className="scene-grid" aria-hidden="true" />
        <div className="scene-label scene-label-top"><span>{siteContent.hero.compass.heading}</span><span>{siteContent.hero.compass.code}</span></div>
        <Suspense fallback={<div className="compass-placeholder" aria-hidden="true" />}>
          <PrincipleCompass rotation={rotation} pulse={pulse} reducedMotion={reducedMotion} />
        </Suspense>
        <div className="scene-node-label label-request"><span /> {workingPrinciples[0].label.toUpperCase()}</div>
        <div className="scene-node-label label-outcome">{workingPrinciples.at(-1)?.label.toUpperCase()} <span /></div>
        <button
          type="button"
          className="scene-control"
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => setPulse((value) => value + 1)}
          aria-label={reducedMotion ? siteContent.hero.compass.reducedMotionAriaLabel : siteContent.hero.compass.advanceAriaLabel}
        >
          <Icon name="arrow" size={15} /> {reducedMotion ? siteContent.hero.compass.reducedMotionControl : siteContent.hero.compass.control}
        </button>
        <span className="sr-only" aria-live="polite">{pulse ? `${siteContent.hero.compass.announcementLead} ${((pulse) % workingPrinciples.length) + 1} ${siteContent.hero.compass.announcementPositionSeparator} ${workingPrinciples.length}.` : ''}</span>
        <div className="scene-status"><span className="status-dot" /> {siteContent.hero.compass.status}</div>
      </div>

      <div className="hero-bottom" data-reveal>
        {siteContent.hero.capabilities.map((capability, index) => (
          <span key={capability}>{index > 0 && <i />}{capability}</span>
        ))}
        <a href="#story" aria-label={siteContent.hero.scrollAriaLabel}>{siteContent.hero.scrollLabel} <span>↓</span></a>
      </div>
    </section>
  );
}

export default Hero;
