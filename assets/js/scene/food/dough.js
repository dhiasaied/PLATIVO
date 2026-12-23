import * as THREE from 'three';
import { noiseGlsl } from '../glsl.js';

/** The baked textures cover this many units on each side of the pizza centre. */
export const EXTENT = 1.2;
export const MAX_POOLS = 26;

/**
 * One continuous skin: flat centre, puffed rim, then tucked under the base.
 * UVs follow the length of the profile, so the rim gets as many texels as the top.
 */
export function createDoughGeometry(rings, segments, random) {
    const rim = new THREE.CatmullRomCurve3([
        [0.79, 0.05], [0.815, 0.062], [0.842, 0.112], [0.878, 0.158], [0.92, 0.17],
        [0.962, 0.152], [0.993, 0.108], [1.0, 0.06], [0.984, 0.02], [0.94, 0.002],
    ].map(([r, y]) => new THREE.Vector3(r, y, 0)));

    const flatRings = Math.floor(rings * 0.4);
    const profile = [];
    for (let i = 0; i < flatRings; i++) {
        const r = (0.79 * i) / flatRings;
        profile.push({ r, y: 0.05, s: r, rim: 0 });
    }
    let length = 0.79;
    let last = rim.getPoint(0);
    for (let i = 0; i <= rings - flatRings; i++) {
        const p = rim.getPointAt(i / (rings - flatRings));
        length += p.distanceTo(last);
        last = p;
        profile.push({ r: p.x, y: p.y, s: length, rim: Math.min(1, (p.x - 0.79) / 0.08) });
    }

    const waves = [2, 3, 5, 8, 13].map((k) => ({ k, phase: random.range(0, 6.28), a: random.range(0.5, 1) / Math.sqrt(k) }));
    const wave = (angle, shift) => waves.reduce((sum, w) => sum + w.a * Math.sin(w.k * angle + w.phase * shift), 0);

    const position = [];
    const uv = [];
    const index = [];
    for (const point of profile) {
        for (let j = 0; j < segments; j++) {
            const angle = (j / segments) * Math.PI * 2;
            const r = point.r * (1 + 0.013 * wave(angle, 1) * (point.r / 0.95));
            const y = point.y * (1 + 0.17 * wave(angle, 2.3) * point.rim);
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            position.push(r * cos, y, r * sin);
            uv.push(0.5 + (point.s * cos) / (2 * EXTENT), 0.5 - (point.s * sin) / (2 * EXTENT));
        }
    }
    for (let i = 0; i < profile.length - 1; i++) {
        for (let j = 0; j < segments; j++) {
            const a = i * segments + j;
            const b = i * segments + ((j + 1) % segments);
            index.push(a, b, a + segments, a + segments, b, b + segments);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
}

const surface = /* glsl */ `
uniform float uSeed, uWhite, uChar, uHerbs;
uniform vec3 uSauceA, uSauceB;
uniform vec4 uPools[${MAX_POOLS}];
uniform int uPoolCount;
${noiseGlsl}

struct Surface { float height; float rough; vec3 color; };

float poolField(vec2 p) {
    vec2 q = p + (vec2(fbm(p * 7. + uSeed), fbm(p * 7. + uSeed + 31.)) - .5) * .16;
    float sum = 0.;
    for (int i = 0; i < ${MAX_POOLS}; i++) {
        if (i >= uPoolCount) break;
        float d = length(q - uPools[i].xy) / uPools[i].z;
        sum += exp(-d * d * 1.6);
    }
    return sum;
}

Surface surfaceAt(vec2 p) {
    Surface o;
    float r = length(p);
    vec2 s = p + uSeed * 3.1;
    float inside = 1. - smoothstep(.775, .83, r + (fbm(s * 9.) - .5) * .05);

    // Crust: broad swelling and a few proofed bubbles; fine pores stay subtle.
    float swell = fbm(s * 3.2);
    vec2 big = cells(s * 5.5);
    vec2 small = cells(s * 15. + 5.);
    float blister = smoothstep(.6, .0, big.x) * step(.5, big.y);
    float bead = smoothstep(.42, .0, small.x) * step(.7, small.y);
    float pores = fbm(s * 30.);
    float crest = exp(-pow((r - .945) / .08, 2.));
    float crustHeight = (swell - .5) * .05 + blister * .030 + bead * .007 + (pores - .5) * .0035;

    float heat = clamp(.02 + swell * .72 + crest * .20 + blister * .25, 0., 1.);
    vec3 crust = mix(vec3(.95, .83, .64), vec3(.88, .65, .37), smoothstep(.25, .62, heat));
    crust = mix(crust, vec3(.72, .41, .17), smoothstep(.55, .95, heat));
    crust *= .93 + .14 * pores;
    // Leopard spotting: clusters of char wherever the fire side of the oven caught it.
    float side = smoothstep(.46, .70, fbm(s * 1.3 + 9.));
    float patchy = fbm(s * 7. + 3.) + crest * .10 + side * .17 + blister * .10;
    float charMask = smoothstep(.93 - uChar * .16, 1.06 - uChar * .16, patchy);
    float spot = smoothstep(.34, .10, small.x + (pores - .5) * .35) * step(.80 - uChar * .22, small.y) * smoothstep(.15, .6, crest + side * .3);
    charMask = clamp(max(charMask, spot * .8), 0., 1.);
    crust = mix(crust, mix(vec3(.45, .22, .10), vec3(.13, .07, .045), smoothstep(.3, .8, charMask)), smoothstep(0., .55, charMask) * .94);
    float flour = smoothstep(1.02, 1.1, r) * .5 + smoothstep(.60, .8, fbm(s * 9. + 40.)) * .25;
    crust = mix(crust, vec3(.97, .92, .82), flour * (1. - charMask));

    // Sauce: pulp, darker reductions, orange oil.
    float pulp = fbm(s * 11.);
    float fine = vnoise(s * 60.);
    float oil = smoothstep(.56, .70, fbm(s * 6. + 70.));
    vec3 sauce = mix(uSauceA, uSauceB, smoothstep(.28, .72, pulp + (fine - .5) * .22));
    sauce = mix(sauce, sauce * vec3(1.25, 1.05, .75) + vec3(.06, .03, 0.), oil * .55 * (1. - uWhite));
    sauce = mix(sauce, vec3(.80, .60, .32), uWhite * smoothstep(.55, .74, fbm(s * 8. + 12.)) * .6);
    sauce *= mix(1., .62, smoothstep(.66, .80, r) * (1. - uWhite * .6));
    float sauceHeight = (pulp - .5) * .030 + (fine - .5) * .0018;

    // Melted cheese pools with toasted blisters and stained edges.
    float field = poolField(p);
    float cheese = smoothstep(.30, .62, field);
    float bulge = smoothstep(.30, 1.15, field);
    float browning = fbm(s * 12. + 21.);
    float toast = smoothstep(.56, .74, browning + bulge * .06);
    vec3 milk = mix(vec3(.99, .93, .79), vec3(.96, .83, .58), fbm(s * 16.));
    milk = mix(milk, vec3(.80, .47, .18), toast * .75);
    milk = mix(milk, vec3(.40, .19, .08), smoothstep(.72, .84, browning) * .8);
    milk = mix(mix(sauce, vec3(.93, .55, .25), .55 * (1. - uWhite)), milk, smoothstep(.36, .74, field));
    vec3 top = mix(sauce, milk, cheese);

    // Dried oregano and pepper.
    vec2 fleck = cells(s * 34.);
    float herb = smoothstep(.17, .10, fleck.x) * step(1. - uHerbs, fleck.y);
    top = mix(top, vec3(.17, .19, .07), herb * .85);

    float topHeight = sauceHeight * (1. - cheese * .7) + bulge * .030 + herb * .004;
    // Contact shade where the sauce runs into the rim.
    float shade = 1. - .35 * exp(-pow((r - .815) / .03, 2.));

    o.height = mix(crustHeight, topHeight, inside);
    o.color = mix(crust, top, inside) * shade;
    float wet = mix(.50 + fine * .16, .24, oil);
    o.rough = mix(.78 + charMask * .12, mix(wet, .46 + toast * .16, cheese), inside);
    return o;
}
`;

const fragmentShader = `${surface}
void main() {
    Surface s = surfaceAt((vUv - .5) * ${(EXTENT * 2).toFixed(2)});
    outColor = vec4(pow(s.color, vec3(2.2)), 1.);
    outData = vec4(s.height, s.rough, 0., 1.);
}`;

/** Bakes colour, normal and height/roughness maps for one recipe. */
export function bakeDough(baker, size, look, random) {
    const pools = scatterPools(look.poolCount ?? 0, look.poolSize ?? 0.15, random).slice(0, MAX_POOLS);
    return baker.bake({
        size, extent: EXTENT, fragmentShader,
        uniforms: {
            uSeed: look.seed,
            uWhite: look.white ? 1 : 0,
            uChar: look.char ?? 0.5,
            uHerbs: look.herbs ?? 0,
            uSauceA: new THREE.Vector3(...look.sauce[0]),
            uSauceB: new THREE.Vector3(...look.sauce[1]),
            uPools: Array.from({ length: MAX_POOLS }, (_, i) => new THREE.Vector4(...(pools[i] ?? [9, 9, 1, 0]))),
            uPoolCount: pools.length,
        },
    });
}

function scatterPools(count, size, random) {
    const pools = [];
    for (let tries = 0; pools.length < count && tries < 900; tries++) {
        const angle = random() * Math.PI * 2;
        const r = Math.sqrt(random()) * 0.68;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        const radius = size * random.range(0.7, 1.25);
        if (pools.every((p) => Math.hypot(p[0] - x, p[1] - y) > (p[2] + radius) * 0.72)) {
            pools.push([x, y, radius, 1]);
        }
    }
    return pools;
}
