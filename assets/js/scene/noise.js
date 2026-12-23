import * as THREE from 'three';
import { seeded } from '../core/random.js';

const SIZE = 256;

function createNoise() {
    const random = seeded(2026);
    const values = new Uint16Array(SIZE * SIZE * 4).map(() => THREE.DataUtils.toHalfFloat(random()));
    const texture = new THREE.DataTexture(values, SIZE, SIZE, THREE.RGBAFormat, THREE.HalfFloatType);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
}

/** The random table read by glsl.js, as a uniform every shader can share. */
export const noiseUniform = { value: createNoise() };
