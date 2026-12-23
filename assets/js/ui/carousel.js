import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import { reducedMotion } from '../core/quality.js';

/** Ties the wheel to three inputs that all end up as scroll position: scrolling, dragging and buttons. */
export function createCarousel({ world, lenis, onOpen }) {
    const section = document.querySelector('#table');
    const stage = section.querySelector('.stage');
    const dishes = [...section.querySelectorAll('.dish')];
    const dots = [...section.querySelectorAll('.marks button')];
    const hint = section.querySelector('.hint');
    const last = dishes.length - 1;
    let shown = -1;
    let dragging = false;

    const trigger = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
            if (world) world.progress = self.progress * last;
            present(Math.round(self.progress * last));
            hint.classList.toggle('is-hidden', self.progress > 0.02);
        },
    });

    const inside = () => lenis.scroll >= trigger.start && lenis.scroll <= trigger.end;
    const current = () => Math.max(0, Math.min(last, Math.round(((lenis.scroll - trigger.start) / (trigger.end - trigger.start)) * last)));
    const offset = (index) => trigger.start + ((trigger.end - trigger.start) * index) / last;

    function present(index) {
        if (index === shown) return;
        const previous = dishes[shown];
        const direction = index > shown ? 1 : -1;
        const first = shown === -1;
        shown = index;
        const next = dishes[index];
        dots.forEach((dot, i) => dot.toggleAttribute('aria-current', i === index));
        dishes.forEach((dish) => { dish.inert = dish !== next; });
        const quick = reducedMotion.matches || first;

        if (previous) {
            gsap.killTweensOf(previous.querySelectorAll('.word > span, .rise'));
            gsap.to(previous.querySelectorAll('.word > span'), { yPercent: -140 * direction, duration: quick ? 0 : 0.4, ease: 'power3.in' });
            gsap.to(previous.querySelectorAll('.rise'), { autoAlpha: 0, duration: quick ? 0 : 0.28 });
        }
        gsap.killTweensOf(next.querySelectorAll('.word > span, .rise'));
        gsap.fromTo(next.querySelectorAll('.word > span'), { yPercent: 140 * direction }, { yPercent: 0, duration: quick ? 0 : 0.85, delay: quick ? 0 : 0.3, stagger: 0.06, ease: 'expo.out' });
        gsap.fromTo(next.querySelectorAll('.rise'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: quick ? 0 : 0.6, delay: quick ? 0 : 0.38, stagger: 0.06, ease: 'power3.out' });
    }

    function goTo(index, options = {}) {
        const target = Math.max(0, Math.min(last, index));
        return lenis.scrollTo(offset(target), { duration: 1.25, easing: (t) => 1 - (1 - t) ** 4, immediate: reducedMotion.matches, ...options });
    }

    // Settle on the closest pizza once the page stops moving.
    let timer;
    lenis.on('scroll', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (dragging || lenis.isStopped || !inside() || lenis.scroll >= trigger.end - 2) return;
            const target = offset(current());
            if (Math.abs(target - lenis.scroll) > 3) goTo(current(), { duration: 0.8 });
        }, 170);
    });

    // Horizontal drag, or a flick, turns the wheel. Vertical touches still scroll the page.
    let start = null;
    stage.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || event.target.closest('button, a')) return;
        start = { x: event.clientX, y: event.clientY, scroll: lenis.scroll, time: performance.now(), id: event.pointerId };
    });
    window.addEventListener('pointermove', (event) => {
        if (start && event.pointerId === start.id) {
            const dx = event.clientX - start.x;
            if (!dragging && Math.abs(dx) > 7) {
                dragging = true;
                stage.setPointerCapture(start.id);
                stage.classList.add('is-dragging');
            }
            if (dragging) {
                const perDish = (trigger.end - trigger.start) / last;
                const reach = Math.min(620, window.innerWidth * 0.62);
                const target = Math.max(trigger.start, Math.min(trigger.end - 1, start.scroll - (dx / reach) * perDish));
                lenis.scrollTo(target, { immediate: true });
            }
        } else if (world && event.pointerType === 'mouse' && inside()) {
            stage.classList.toggle('is-over', !event.target.closest('button, a') && world.pick(...normalised(event)) >= 0);
        }
    });
    const release = (event) => {
        if (!start || event.pointerId !== start.id) return;
        const { x, y, time, scroll } = start;
        start = null;
        const dx = event.clientX - x;
        if (dragging) {
            dragging = false;
            stage.classList.remove('is-dragging');
            const speed = dx / Math.max(1, performance.now() - time);
            const from = Math.round(((scroll - trigger.start) / (trigger.end - trigger.start)) * last);
            const flicked = Math.abs(speed) > 0.35 && current() === from;
            goTo(flicked ? from - Math.sign(dx) : current(), { duration: 0.9 });
        } else if (event.type === 'pointerup' && world && Math.hypot(dx, event.clientY - y) < 7 && inside()) {
            const index = world.pick(...normalised(event));
            if (index === shown) onOpen(index);
            else if (index >= 0) goTo(index);
        }
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    window.addEventListener('keydown', (event) => {
        if (!inside() || event.target.closest('input, select, textarea, dialog') || event.metaKey || event.ctrlKey || event.altKey) return;
        const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (by) {
            event.preventDefault();
            goTo(shown + by);
        }
    });

    dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));
    section.querySelectorAll('[data-step]').forEach((button) => button.addEventListener('click', () => goTo(shown + Number(button.dataset.step))));

    dishes.forEach((dish) => gsap.set(dish.querySelectorAll('.rise'), { autoAlpha: 0 }));
    dishes.forEach((dish) => gsap.set(dish.querySelectorAll('.word > span'), { yPercent: 140 }));
    section.classList.add('is-live');
    return { goTo, present, get index() { return Math.max(0, shown); }, inside, trigger, start: () => present(current()) };
}

export const normalised = (event) => [(event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2];
