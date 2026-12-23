import * as THREE from 'three';
import { noise3 } from './noise.js';

/** Builds a surface from fn(u, v) => [x, y, z] with u in [-1, 1] and v in [0, 1]. */
export function sheet(columns, rows, fn) {
    const position = [];
    const uv = [];
    const index = [];
    for (let i = 0; i <= rows; i++) {
        for (let j = 0; j <= columns; j++) {
            const u = (j / columns) * 2 - 1;
            const v = i / rows;
            position.push(...fn(u, v));
            uv.push(u * 0.5 + 0.5, v);
            if (i < rows && j < columns) {
                const a = i * (columns + 1) + j;
                const b = a + columns + 1;
                index.push(a, b, a + 1, a + 1, b, b + 1);
            }
        }
    }
    return finish(position, uv, index);
}

/** Builds a disc from fn(angle, radius 0..1) => [x, y, z], with UVs laid flat over it. */
export function disc(rings, segments, fn) {
    const position = [];
    const uv = [];
    const index = [];
    for (let i = 0; i <= rings; i++) {
        for (let j = 0; j < segments; j++) {
            const angle = (j / segments) * Math.PI * 2;
            const r = i / rings;
            position.push(...fn(angle, r));
            uv.push(0.5 + Math.cos(angle) * r * 0.5, 0.5 - Math.sin(angle) * r * 0.5);
            if (i < rings) {
                const a = i * segments + j;
                const b = i * segments + ((j + 1) % segments);
                index.push(a, b, a + segments, a + segments, b, b + segments);
            }
        }
    }
    return finish(position, uv, index);
}

function finish(position, uv, index) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
}

/** A solid of revolution whose UVs are a flat projection from above. */
export function turned(points, segments = 28) {
    const geometry = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
    const radius = Math.max(...points.map(([r]) => r));
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
        geometry.attributes.uv.setXY(i, 0.5 + position.getX(i) / radius / 2, 0.5 - position.getZ(i) / radius / 2);
    }
    return geometry;
}

/** A sphere pushed in and out by noise. */
export function blob(radius, detail, amount, frequency, seed) {
    const geometry = new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.7));
    const position = geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i);
        const n = noise3(v.x * frequency / radius + seed, v.y * frequency / radius, v.z * frequency / radius);
        v.multiplyScalar(1 + (n - 0.5) * 2 * amount);
        position.setXYZ(i, v.x, v.y, v.z);
    }
    geometry.computeVertexNormals();
    // The sphere has a seam; averaging its two edges hides the crease.
    const columns = detail + 1;
    const normal = geometry.attributes.normal;
    for (let row = 0; row * columns < position.count; row++) {
        const a = row * columns;
        const b = a + detail;
        v.fromBufferAttribute(normal, a);
        v.x += normal.getX(b); v.y += normal.getY(b); v.z += normal.getZ(b);
        v.normalize();
        normal.setXYZ(a, v.x, v.y, v.z);
        normal.setXYZ(b, v.x, v.y, v.z);
    }
    return geometry;
}

/** Joins indexed geometries that share the position, normal and uv attributes. */
export function merge(geometries) {
    const position = [];
    const normal = [];
    const uv = [];
    const index = [];
    for (const source of geometries) {
        const base = position.length / 3;
        for (const [name, target] of [['position', position], ['normal', normal], ['uv', uv]]) {
            for (const value of source.attributes[name].array) target.push(value);
        }
        const count = source.attributes.position.count;
        const order = source.index ? source.index.array : Array.from({ length: count }, (_, i) => i);
        for (const i of order) index.push(base + i);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    return geometry;
}
