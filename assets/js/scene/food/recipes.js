// How each pizza is dressed. `layers` keys match the "layer" names in data/menu.json.
const tomato = [[0.48, 0.055, 0.025], [0.82, 0.20, 0.07]];
const cream = [[0.93, 0.85, 0.68], [0.98, 0.93, 0.81]];

export const recipes = {
    marinara: {
        seed: 1.7, sauce: tomato, char: 0.8, herbs: 0.3,
        layers: {
            garlic: { count: 34, radius: 0.68, gap: 0.09, size: [0.7, 1.2] },
            capers: { count: 24, radius: 0.64, gap: 0.07, size: [0.8, 1.2] },
            basil: { count: 9, radius: 0.55, gap: 0.27, size: [0.24, 0.36], lift: 0.02 },
        },
        garnish: [['basil', 1.3, -0.5, 0.3, 0.72, 0.6], ['basil', 1.02, 0.95, 0.24, 0.62, 2.2], ['basil', -1.02, 1.05, 0.34, 0.68, -2.0], ['vine', -1.32, -0.42, 0.1, 0.78, 0.5]],
    },
    'burrata-rocket': {
        seed: 3.2, sauce: tomato, char: 0.35, herbs: 0.1, poolCount: 7, poolSize: 0.13,
        layers: {
            prosciutto: { count: 8, radius: 0.55, gap: 0.36, size: [0.85, 1.1], lift: 0.0 },
            cherry: { count: 12, radius: 0.64, gap: 0.2, size: [0.8, 1.05], lift: 0.03 },
            burrata: { count: 8, radius: 0.54, gap: 0.3, size: [0.5, 0.8], lift: 0.08, centre: 1.9 },
            rocket: { count: 32, radius: 0.6, gap: 0.05, size: [0.3, 0.5], lift: 0.09 },
        },
        garnish: [['basil', -1.18, -0.62, 0.32, 0.66, -0.9], ['basil', 1.05, -0.95, 0.26, 0.6, 0.8], ['basil', -1.02, 1.05, 0.3, 0.72, -2.4], ['vine', 1.28, 0.5, 0.1, 0.72, -0.7]],
    },
    'funghi-truffle': {
        seed: 5.9, sauce: cream, white: true, char: 1, herbs: 0.22, poolCount: 12, poolSize: 0.15,
        layers: {
            mushroom: { count: 24, radius: 0.66, gap: 0.19, size: [0.75, 1.1], lift: 0.03 },
            rocket: { count: 20, radius: 0.5, gap: 0.08, size: [0.3, 0.46], lift: 0.06 },
            parmesan: { count: 13, radius: 0.6, gap: 0.22, size: [0.75, 1.15], lift: 0.1 },
        },
        garnish: [['mushroom', 1.22, 0.5, 0.02, 0.85, 0.6], ['mushroom', 1.02, 0.92, 0.02, 0.62, 2.4], ['rocket', -1.2, -0.7, 0.26, 0.95, 0.9], ['basil', 1.08, -0.86, 0.3, 0.62, 0.9], ['basil', -1.05, 1.0, 0.3, 0.64, -2.2]],
    },
    diavola: {
        seed: 7.4, sauce: tomato, char: 0.7, herbs: 0.12, poolCount: 15, poolSize: 0.15,
        layers: {
            salami: { count: 14, radius: 0.62, gap: 0.31, size: [0.9, 1.05], lift: 0.01 },
            nduja: { count: 18, radius: 0.64, gap: 0.12, size: [0.7, 1.3], lift: 0.01 },
            chilli: { count: 26, radius: 0.66, gap: 0.08, size: [0.75, 1.2], lift: 0.035 },
            basil: { count: 5, radius: 0.5, gap: 0.36, size: [0.26, 0.34], lift: 0.07 },
        },
        garnish: [['chilli', 1.3, 0.35, 0.09, 1.0, -0.5], ['chilli', -1.28, -0.55, 0.09, 0.85, 0.7], ['basil', 1.08, -0.86, 0.3, 0.64, 0.8], ['basil', -1.0, 1.05, 0.3, 0.66, -2.3]],
    },
    ortolana: {
        seed: 2.6, sauce: tomato, char: 0.5, herbs: 0.18, poolCount: 16, poolSize: 0.15,
        layers: {
            courgette: { count: 12, radius: 0.61, gap: 0.31, size: [0.95, 1.15], lift: 0.012 },
            pepper: { count: 11, radius: 0.55, gap: 0.2, size: [0.8, 1.1], lift: 0.045 },
            onion: { count: 14, radius: 0.58, gap: 0.16, size: [0.8, 1.25], lift: 0.06 },
            olive: { count: 20, radius: 0.64, gap: 0.12, size: [0.85, 1.1], lift: 0.05 },
        },
        garnish: [['olive', 1.3, 0.3, 0.13, 0.95, 0.4], ['olive', 1.17, 0.62, 0.13, 0.85, 1.4], ['olive', 1.43, 0.6, 0.13, 0.9, 2.2], ['basil', 1.1, -0.86, 0.3, 0.64, 0.8], ['basil', -1.05, 1.02, 0.3, 0.66, -2.3], ['garlic', -1.22, -0.62, 0.13, 1.0, 0.6]],
    },
    'mortadella-pistachio': {
        seed: 8.8, sauce: cream, white: true, char: 0.45, herbs: 0.06, poolCount: 12, poolSize: 0.15,
        layers: {
            mortadella: { count: 9, radius: 0.55, gap: 0.42, size: [0.9, 1.08], lift: 0.0, centre: 1.05 },
            burrata: { count: 9, radius: 0.58, gap: 0.27, size: [0.3, 0.5], lift: 0.1 },
            pistachio: { count: 190, radius: 0.68, gap: 0.02, size: [0.6, 1.5], lift: 0.1 },
            basil: { count: 5, radius: 0.48, gap: 0.38, size: [0.24, 0.32], lift: 0.15 },
        },
        garnish: [['pistachio', 1.26, 0.35, 0.05, 1.1, 0.4], ['pistachio', 1.42, 0.52, 0.05, 1, 1.7], ['pistachio', 1.18, 0.66, 0.05, 1.1, 2.6], ['pistachio', 1.36, 0.8, 0.05, 0.9, 0.9], ['basil', 1.08, -0.86, 0.3, 0.64, 0.8], ['basil', -1.05, 1.02, 0.3, 0.68, -2.3], ['garlic', -1.24, -0.6, 0.13, 0.95, 0.6]],
    },
};
