import * as THREE from 'three';
import { noiseGlsl } from './glsl.js';

const fragmentShader = /* glsl */ `
${noiseGlsl}
// Grain runs along v.
void main() {
    vec2 uv = vUv;
    float bend = (fbm(vec2(uv.x * 1.5, uv.y * 1.2)) - .5) * .35;
    float rings = sin((uv.x + bend) * 26. + fbm(uv * vec2(4., 1.)) * 5.) * .5 + .5;
    float fibre = fbm(vec2(uv.x * 90., uv.y * 2.2));
    float pores = smoothstep(.66, .82, vnoise(vec2(uv.x * 230., uv.y * 7.)));
    float g = rings * .16 + fibre * .56 + .20 - pores * .22;
    vec3 c = mix(vec3(.45, .28, .18), vec3(.74, .53, .37), smoothstep(.10, .85, g));
    c *= .90 + .20 * fbm(uv * vec2(3., 1.5) + 11.);
    c = mix(c, vec3(.90, .82, .70), smoothstep(.988, .996, vnoise(uv * 190.)) * .45);
    outColor = vec4(pow(c, vec3(2.2)), 1.);
    outData = vec4(g * .007, .72 - g * .18 + .12 * fbm(uv * 7.), 0., 1.);
}`;

/** One set of plank textures, shared by the wheel, its rim and the table underneath. */
export function createWood(baker, size) {
    const { map, data, normalMap } = baker.bake({ size, extent: 0.5, strength: 0.5, wrap: THREE.MirroredRepeatWrapping, fragmentShader });
    return { map, roughnessMap: data, normalMap };
}
