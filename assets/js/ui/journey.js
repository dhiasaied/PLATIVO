import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import { reducedMotion } from '../core/quality.js';

const STAGES = [[0, 'On the peel'], [0.17, 'Into the fire'], [0.42, 'Rim rising'], [0.68, 'Blistering'], [0.93, 'Ready']];

/** Everything below the wheel: moves the camera along its track and bakes the pizza as you scroll. */
export function createJourney(world) {
    const legs = [0, 0, 0, 0];
    const leg = (index, options, onUpdate) => ScrollTrigger.create({
        ...options,
        onUpdate: (self) => {
            legs[index] = self.progress;
            if (world) world.rig.track = legs.reduce((sum, value) => sum + value, 0);
            onUpdate?.(self.progress);
        },
    });

    const oven = document.querySelector('#oven');
    const seconds = oven.querySelector('[data-seconds]');
    const stage = oven.querySelector('[data-stage]');
    const bar = oven.querySelector('.timer i');
    leg(0, { trigger: oven, start: 'top bottom', end: 'top top' });
    leg(1, { trigger: oven, start: 'top top', end: 'bottom bottom' }, (progress) => {
        const bake = Math.min(1, progress / 0.88);
        world?.oven.setBake(bake);
        seconds.textContent = Math.round(Math.max(0, (bake - 0.16) / 0.84) * 90);
        stage.textContent = STAGES.findLast(([from]) => bake >= from)[1];
        gsap.set(bar, { scaleX: bake });
    });
    leg(2, { trigger: '#menu', start: 'top bottom', end: 'bottom bottom' });
    leg(3, { trigger: '#reserve', start: 'top bottom', end: 'top 15%' });

    // The written menu is opaque, so nothing needs drawing while it fills the screen.
    ScrollTrigger.create({
        trigger: '#menu', start: 'top 10px', end: 'bottom bottom',
        onToggle: (self) => { if (world) world.paused = self.isActive; },
    });

    if (!reducedMotion.matches) {
        gsap.utils.toArray('[data-reveal]').forEach((element) => gsap.from(element, {
            y: 34, autoAlpha: 0, duration: 0.9, ease: 'power3.out',
            scrollTrigger: { trigger: element, start: 'top 88%' },
        }));
    }
}
