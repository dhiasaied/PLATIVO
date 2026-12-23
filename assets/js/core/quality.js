// Picks a rendering budget from what the device tells us about itself.
const media = (query) => window.matchMedia(query).matches;

export const reducedMotion = media('(prefers-reduced-motion: reduce)');
export const coarsePointer = media('(pointer: coarse)');

const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 700;
const fewCores = (navigator.hardwareConcurrency || 4) <= 4;

export const tier = smallScreen || (coarsePointer && fewCores) ? 'low' : fewCores ? 'medium' : 'high';

export const quality = {
    high: { pixelRatio: 1.75, foodTexture: 1024, woodTexture: 1024, shadow: 2048, rings: 66, segments: 208 },
    medium: { pixelRatio: 1.5, foodTexture: 1024, woodTexture: 1024, shadow: 1024, rings: 56, segments: 176 },
    low: { pixelRatio: 1.75, foodTexture: 512, woodTexture: 512, shadow: 1024, rings: 52, segments: 144 },
}[tier];
