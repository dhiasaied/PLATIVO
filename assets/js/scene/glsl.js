/**
 * Noise for every procedural shader: textures, fire and steam.
 * It reads a small table of random numbers (see noise.js) instead of hashing,
 * which compiles and runs far faster on integrated and mobile GPUs.
 */
export const noiseGlsl = /* glsl */ `
uniform sampler2D uNoise;
vec4 random4(vec2 p) { return texelFetch(uNoise, ivec2(mod(floor(p), 256.)), 0); }
float hash21(vec2 p) { return random4(p).r; }
float vnoise(vec2 p) {
    vec2 f = fract(p);
    f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return textureLod(uNoise, (floor(p) + f + .5) / 256., 0.).r;
}
float fbm(vec2 p) {
    float v = 0., a = .5;
    for (int i = 0; i < 5; i++) {
        v += a * vnoise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
        a *= .5;
    }
    return v;
}
// x: distance to the nearest cell point, y: random id of that cell.
vec2 cells(vec2 p) {
    vec2 i = floor(p), f = fract(p), best = vec2(9., 0.);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(x, y);
        vec4 n = random4(i + g);
        float d = length(g + n.gb - f);
        if (d < best.x) best = vec2(d, n.a);
    }
    return best;
}
`;
