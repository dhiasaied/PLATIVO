import gsap from 'gsap';
import { reducedMotion } from '../core/quality.js';

/** Slides a native <dialog> in and out, and freezes the page behind it. */
export function createDrawer(dialog, lenis, { onClose } = {}) {
    const panel = dialog.querySelector('.panel');
    const axis = () => (window.matchMedia('(max-width: 760px) and (max-aspect-ratio: 1), (max-aspect-ratio: 9/10)').matches ? 'yPercent' : 'xPercent');
    let closing = false;

    function open() {
        if (dialog.open) return;
        closing = false;
        lenis.stop();
        dialog.showModal();
        gsap.killTweensOf(panel);
        gsap.fromTo(panel, { xPercent: 0, yPercent: 0, [axis()]: 100 }, { [axis()]: 0, duration: reducedMotion.matches ? 0 : 0.75, ease: 'expo.out' });
        dialog.classList.add('is-open');
    }

    function close() {
        if (!dialog.open || closing) return;
        closing = true;
        dialog.classList.remove('is-open');
        onClose?.();
        gsap.to(panel, {
            [axis()]: 100, duration: reducedMotion.matches ? 0 : 0.42, ease: 'power3.in',
            onComplete: () => { dialog.close(); lenis.start(); },
        });
    }

    dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
    dialog.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', close));
    return { open, close, dialog, panel };
}
