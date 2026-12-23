import * as THREE from 'three';
import { seeded } from '../core/random.js';
import { WHEEL_RADIUS, ORBIT, TABLE_RADIUS, TABLE_Y } from './constants.js';

/** The turning table: radial planks, a dark rim, branded lettering and the pizzas on top. */
export class Wheel extends THREE.Group {
    constructor(wood, lettering) {
        super();
        this.pizzas = [];
        const material = new THREE.MeshStandardMaterial({ ...wood, vertexColors: true });
        const planks = new THREE.Mesh(createPlanks(34), material);
        planks.receiveShadow = true;

        const dark = new THREE.MeshStandardMaterial({ ...wood, color: '#5b463c' });
        const rim = new THREE.Mesh(createRim(), dark);
        rim.receiveShadow = rim.castShadow = true;

        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.08, 64), dark);
        hub.position.y = 0.03;
        hub.castShadow = hub.receiveShadow = true;

        const gap = new THREE.Mesh(new THREE.CircleGeometry(WHEEL_RADIUS, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0e0805', roughness: 1 }));
        gap.position.y = -0.05;

        const ink = new THREE.MeshBasicMaterial({ color: '#f1d9bb', transparent: true, opacity: 0.34, depthWrite: false });
        const line = new THREE.Mesh(flatRing(4.6, 4.617, 180), ink);
        line.position.y = 0.006;
        const text = new THREE.Mesh(flatRing(4.66, 4.94, 180), new THREE.MeshBasicMaterial({ map: letterTexture(lettering), transparent: true, opacity: 0.5, depthWrite: false }));
        text.position.y = 0.007;

        this.add(planks, rim, hub, gap, line, text);
    }

    addPizza(pizza, index, count) {
        const angle = (index / count) * Math.PI * 2;
        pizza.position.set(Math.sin(angle) * ORBIT, 0, -Math.cos(angle) * ORBIT);
        pizza.userData.index = index;
        this.pizzas.push(pizza);
        this.add(pizza);
    }
}

/** The larger fixed table the wheel sits on. */
export function createTable(wood) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ ...wood, color: '#4a3a32' });
    const geometry = new THREE.LatheGeometry([
        [0, 0], [TABLE_RADIUS - 0.15, 0], [TABLE_RADIUS - 0.04, -0.04], [TABLE_RADIUS, -0.14], [TABLE_RADIUS - 0.05, -0.42], [TABLE_RADIUS - 0.4, -0.5],
    ].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 128);
    planarUv(geometry, 0.16);
    const top = new THREE.Mesh(geometry, material);
    top.receiveShadow = true;
    top.position.y = TABLE_Y;
    group.add(top);
    return group;
}

export function planarUv(geometry, scale) {
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) * scale, position.getZ(i) * scale * 0.4);
}

function createPlanks(count) {
    const random = seeded(77);
    const position = [];
    const normal = [];
    const uv = [];
    const color = [];
    const index = [];
    const inner = 0.4;
    const outer = WHEEL_RADIUS;
    const bevel = 0.014;
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
        const middle = ((i + 0.5) / count) * Math.PI * 2;
        const half = Math.PI / count;
        const offset = [random() * 7, random() * 7];
        tint.setHSL(0.06 + random() * 0.012, 0.16, random.range(0.7, 0.9));
        const along = [Math.sin(middle), -Math.cos(middle)];
        const across = [Math.cos(middle), Math.sin(middle)];
        const base = position.length / 3;
        const steps = 6;
        // Four vertices across: lower edge, top edge, top edge, lower edge.
        for (let s = 0; s <= steps; s++) {
            const r = inner + ((outer - inner) * s) / steps;
            const w = r * Math.tan(half) - 0.008;
            for (const [side, y] of [[-w, -0.03], [-w + bevel, 0], [w - bevel, 0], [w, -0.03]]) {
                position.push(along[0] * r + across[0] * side, y, along[1] * r + across[1] * side);
                const lean = y < 0 ? Math.sign(side) * 0.8 : 0;
                const n = Math.hypot(lean, 1);
                normal.push((across[0] * lean) / n, 1 / n, (across[1] * lean) / n);
                uv.push(side * 0.62 + offset[0], r * 0.17 + offset[1]);
                const shade = y < 0 ? 0.35 : 1;
                color.push(tint.r * shade, tint.g * shade, tint.b * shade);
            }
        }
        for (let s = 0; s < steps; s++) {
            for (let k = 0; k < 3; k++) {
                const a = base + s * 4 + k;
                index.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
            }
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geometry.setIndex(index);
    return geometry;
}

function createRim() {
    const R = WHEEL_RADIUS;
    const geometry = new THREE.LatheGeometry([
        [R - 0.01, -0.05], [R, 0.045], [R + 0.03, 0.075], [R + 0.3, 0.075], [R + 0.36, 0.04], [R + 0.38, -0.05], [R + 0.36, -0.3], [R + 0.2, -0.36],
    ].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 180);
    const { uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.5, uv.getX(i) * 14);
    return geometry;
}

function flatRing(inner, outer, segments) {
    const geometry = new THREE.RingGeometry(inner, outer, segments, 1);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
        const row = i < segments + 1 ? 0 : 1;
        // Clockwise seen from above, so the lettering reads from the seat below the wheel.
        uv.setXY(i, 1 - (i % (segments + 1)) / segments, row);
    }
    return geometry.rotateX(-Math.PI / 2);
}

function letterTexture(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 4096;
    canvas.height = 128;
    const c = canvas.getContext('2d');
    c.fillStyle = '#f1d9bb';
    c.font = '600 84px "JetBrains Mono", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const letters = [...text];
    letters.forEach((letter, i) => c.fillText(letter, ((i + 0.5) / letters.length) * canvas.width, 68));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.x = 2;
    texture.anisotropy = 8;
    return texture;
}
