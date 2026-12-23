import * as THREE from 'three';
import { noiseGlsl } from './glsl.js';
import { noiseUniform } from './noise.js';

/** A few soft sheets of steam that always face the camera. */
export class Steam extends THREE.Group {
    constructor(count = 3, width = 1.5, height = 2.1) {
        super();
        this.uniforms = { uTime: { value: 0 }, uAmount: { value: 0 }, uNoise: noiseUniform };
        const geometry = new THREE.PlaneGeometry(width, height).translate(0, height / 2, 0);
        for (let i = 0; i < count; i++) {
            const material = new THREE.ShaderMaterial({
                transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
                uniforms: { ...this.uniforms, uOffset: { value: i * 13.7 } },
                vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
                fragmentShader: /* glsl */ `
                    varying vec2 vUv;
                    uniform float uTime, uOffset, uAmount;
                    ${noiseGlsl}
                    void main() {
                        vec2 p = vec2(vUv.x * 1.5, vUv.y * 1.1 - uTime * .16) + uOffset;
                        p.x += (fbm(vec2(vUv.y * 2. - uTime * .2, uOffset)) - .5) * 1.4;
                        float body = smoothstep(.36, .95, fbm(p));
                        float mask = smoothstep(0., .3, vUv.x) * (1. - smoothstep(.7, 1., vUv.x)) * smoothstep(0., .16, vUv.y) * (1. - smoothstep(.35, 1., vUv.y));
                        gl_FragColor = vec4(vec3(1., .94, .87), body * mask * uAmount);
                    }`,
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set((i - (count - 1) / 2) * 0.45, 0.12, (i % 2) * 0.3 - 0.15);
            this.add(mesh);
        }
    }

    update(time, camera) {
        this.uniforms.uTime.value = time;
        for (const mesh of this.children) mesh.quaternion.copy(camera.quaternion);
    }
}
