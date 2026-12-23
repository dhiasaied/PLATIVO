import * as THREE from 'three';
import { noiseUniform } from './noise.js';

const vertexShader = 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/**
 * Draws procedural textures once on the GPU, so no image files have to be downloaded.
 * A shader writes `outColor` (sRGB values) and `outData` (height in red, roughness in green) in one pass.
 */
export class TextureBaker {
    constructor(renderer) {
        this.renderer = renderer;
        this.scene = new THREE.Scene();
        this.camera = new THREE.Camera();
        this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
        this.quad.frustumCulled = false;
        this.scene.add(this.quad);
        this.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        this.materials = new Map();
    }

    /** Returns { map, data, normalMap } for a surface covering 2 * extent units. */
    bake({ fragmentShader, uniforms = {}, size, extent, strength = 1, wrap = THREE.ClampToEdgeWrapping }) {
        const target = this.target(size, wrap, 2);
        const [map, data] = target.textures;
        map.colorSpace = THREE.SRGBColorSpace;
        data.type = THREE.HalfFloatType;
        this.draw(target, `
            in vec2 vUv;
            layout(location = 0) out vec4 outColor;
            layout(location = 1) out vec4 outData;
            ${fragmentShader}`, uniforms);

        const normal = this.target(size, wrap, 1);
        this.draw(normal, `
            in vec2 vUv;
            layout(location = 0) out vec4 outNormal;
            uniform sampler2D uHeight;
            uniform float uTexel, uScale;
            float h(vec2 o) { return textureLod(uHeight, vUv + o * uTexel, 0.).r; }
            void main() {
                vec2 slope = vec2(h(vec2(1, 0)) - h(vec2(-1, 0)), h(vec2(0, 1)) - h(vec2(0, -1))) * uScale;
                outNormal = vec4(normalize(vec3(-slope, 1.)) * .5 + .5, 1.);
            }`, { uHeight: data, uTexel: 1 / size, uScale: (strength * size) / (4 * extent) });
        return { map, data, normalMap: normal.texture };
    }

    target(size, wrap, count) {
        return new THREE.WebGLRenderTarget(size, size, {
            count, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
            anisotropy: this.anisotropy, wrapS: wrap, wrapT: wrap, depthBuffer: false,
        });
    }

    draw(target, fragmentShader, values) {
        // One material per shader: every pizza reuses the same compiled program.
        if (!this.materials.has(fragmentShader)) {
            const uniforms = { uNoise: noiseUniform };
            for (const name of Object.keys(values)) uniforms[name] = { value: null };
            this.materials.set(fragmentShader, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false }));
        }
        const material = this.materials.get(fragmentShader);
        for (const [name, value] of Object.entries(values)) material.uniforms[name].value = value;
        this.quad.material = material;
        const previous = this.renderer.getRenderTarget();
        this.renderer.setRenderTarget(target);
        this.renderer.render(this.scene, this.camera);
        this.renderer.setRenderTarget(previous);
    }

    /** Frees everything only needed while loading. */
    dispose() {
        this.materials.forEach((material) => material.dispose());
        this.materials.clear();
    }
}
