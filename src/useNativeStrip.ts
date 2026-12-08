import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

/** Native horizontal browsing. Never intercepts vertical wheel/touch input. */
export function useNativeStrip(selector: string, enabled = true) {
  const ref = useRef<HTMLDivElement>(null);
  const positions = useRef<number[]>([]);
  const pending = useRef<number | null>(null);
  const interacted = useRef(false);
  const [state, setState] = useState({ active: 0, previous: false, next: true });
  const [announcement, setAnnouncement] = useState('');

  const goTo = (index: number, behavior?: ScrollBehavior) => {
    const el = ref.current;
    if (!el || !positions.current.length) return;
    const target = Math.max(0, Math.min(positions.current.length - 1, index));
    const left = positions.current[target];
    pending.current = left;
    interacted.current = true;
    setState({ active: target, previous: left > 1, next: left < el.scrollWidth - el.clientWidth - 1 });
    el.scrollTo({ left, behavior: behavior ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth') });
    if (Math.abs(el.scrollLeft - left) < 1) {
      pending.current = null;
      setAnnouncement(`Item ${target + 1} of ${positions.current.length}`);
    }
  };

  const step = (direction: number) => {
    const origin = pending.current ?? ref.current?.scrollLeft ?? 0;
    const anchors = positions.current;
    let index = anchors.findIndex((left) => left > origin + 2);
    if (direction < 0) {
      index = -1;
      anchors.forEach((left, item) => { if (left < origin - 2) index = item; });
    }
    if (index >= 0) goTo(index);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.currentTarget.scrollWidth <= event.currentTarget.clientWidth + 1) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') goTo(0);
    else if (event.key === 'End') goTo(positions.current.length - 1);
    else step(event.key === 'ArrowRight' ? 1 : -1);
  };

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return undefined;
    let frame = 0;
    let timer = 0;
    const hasScrollEnd = 'onscrollend' in el;
    const read = () => {
      const left = el.scrollLeft;
      const max = el.scrollWidth - el.clientWidth;
      let active = 0;
      if (max > 1 && left >= max - 2) active = positions.current.length - 1;
      else positions.current.forEach((position, index) => {
        if (Math.abs(position - left) < Math.abs((positions.current[active] ?? 0) - left)) active = index;
      });
      return { active, previous: left > 1, next: left < max - 1 };
    };
    const render = () => {
      frame = 0;
      if (pending.current !== null) return;
      const next = read();
      setState((old) => old.active === next.active && old.previous === next.previous && old.next === next.next ? old : next);
    };
    const measure = () => {
      const items = Array.from(el.querySelectorAll<HTMLElement>(selector));
      const first = items[0]?.offsetLeft ?? 0;
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      positions.current = items.map((item) => Math.max(0, Math.min(max, item.offsetLeft - first)));
      pending.current = null;
      render();
    };
    const settle = () => {
      if (pending.current !== null && Math.abs(el.scrollLeft - pending.current) > 2) return;
      pending.current = null;
      const next = read();
      render();
      if (interacted.current) setAnnouncement(`Item ${next.active + 1} of ${positions.current.length}`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(render);
      if (!hasScrollEnd) {
        clearTimeout(timer);
        timer = window.setTimeout(settle, 140);
      }
    };
    const onInput = () => { interacted.current = true; pending.current = null; };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener('scroll', onScroll, { passive: true });
    if (hasScrollEnd) el.addEventListener('scrollend', settle);
    el.addEventListener('wheel', onInput, { passive: true });
    el.addEventListener('touchstart', onInput, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('scrollend', settle);
      el.removeEventListener('wheel', onInput);
      el.removeEventListener('touchstart', onInput);
      pending.current = null;
    };
  }, [selector, enabled]);

  return { ref, ...state, announcement, goTo, previous: () => step(-1), next: () => step(1), canPrevious: state.previous, canNext: state.next, onKeyDown };
}
