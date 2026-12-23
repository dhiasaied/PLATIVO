import * as THREE from 'three';
import { sheet, disc, turned, blob, merge } from './geometry.js';
import * as paint from './paint.js';

const { sin, cos, abs, PI, pow } = Math;
const cache = new Map();
const once = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
};
const standard = (options) => new THREE.MeshStandardMaterial(options);
const glossy = (options) => new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.12, ...options });
const TWO = THREE.DoubleSide;

/** Basil: broad, cupped along the midrib and quilted between the veins. */
export const basilGeometry = () => once('basil-g', () => sheet(14, 22, (u, v) => {
    const width = 0.33 * pow(sin(PI * pow(v, 0.78)), 0.75);
    const quilt = 0.022 * sin(v * 26 - abs(u) * 5) * sin(PI * abs(u)) * sin(PI * v);
    const cup = 0.15 * pow(abs(u), 1.5) * width * 2.4;
    return [u * width, cup + quilt + 0.16 * sin(PI * v) - 0.14 * v * v, 0.5 - v];
}));

export const leafMaterial = (kind = 'fresh') => once(`leaf-${kind}`, () => {
    const map = once('leaf-map', paint.leafColor);
    const bumpMap = once('leaf-bump', paint.leafRelief);
    return kind === 'fresh'
        ? new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 2.2, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, side: TWO, emissive: '#27540f', emissiveIntensity: 0.22 })
        : standard({ map, bumpMap, bumpScale: 3, roughness: 0.5, side: TWO });
});

/** Rocket: a thin stem opening into rounded lobes. */
export const rocketGeometry = () => once('rocket-g', () => sheet(8, 40, (u, v) => {
    const blade = v < 0.26 ? 0 : pow((v - 0.26) / 0.74, 0.55);
    const lobes = 0.055 + 0.085 * pow(abs(sin((v - 0.26) * 11.5)), 0.7);
    const tip = v > 0.84 ? Math.sqrt(Math.max(0, 1 - pow((v - 0.84) / 0.16, 2))) : 1;
    const width = 0.012 + blade * lobes * tip;
    return [u * width + 0.05 * sin(v * 3), 0.10 * sin(PI * v) + 0.035 * sin(v * 17 + u * 2) * blade * abs(u) + 0.05 * u * u * blade, 0.45 - v * 0.9];
}));

export const cherryMaterial = () => once('cherry-m', () => glossy({ color: '#c4160f', roughness: 0.28, emissive: '#4a0500', emissiveIntensity: 0.35 }));

const cherryHalfGeometry = () => once('cherry-half-g', () => turned([
    [0, 0.066], [0.05, 0.068], [0.086, 0.064], [0.097, 0.05], [0.094, 0.02], [0.075, -0.012], [0.04, -0.028], [0, -0.03],
].reverse(), 24));

/** A round slice gathered into soft, uneven folds; used for both cured meats. */
const gatheredSlice = (radius, folds, height, phase) => disc(16, 80, (a, r) => {
    const gather = 1 - 0.26 * r;
    const wave = sin(a * folds + phase + 0.8 * sin(a * 2 + phase));
    const ruffle = height * pow(r, 1.6) * (0.55 + 0.45 * wave) + height * 0.35 * r * sin(a * (folds * 2 + 1) + r * 3);
    return [cos(a) * r * radius * gather * (1 + 0.07 * wave), 0.03 + ruffle, sin(a) * r * radius * gather * (0.86 + 0.06 * wave)];
});
const prosciuttoGeometry = () => once('prosciutto-g', () => gatheredSlice(0.3, 4, 0.085, 1.1));
const mortadellaGeometry = () => once('mortadella-g', () => gatheredSlice(0.35, 5, 0.095, 0.6));

const salamiGeometry = () => once('salami-g', () => turned([
    [0.158, 0.0], [0.17, 0.03], [0.165, 0.052], [0.152, 0.05], [0.125, 0.026], [0.07, 0.016], [0, 0.014],
], 36));

const mushroomGeometry = () => once('mushroom-g', () => {
    const s = new THREE.Shape();
    s.moveTo(-0.07, -0.42);
    s.bezierCurveTo(-0.1, -0.2, -0.09, -0.08, -0.13, -0.02);
    s.bezierCurveTo(-0.24, -0.1, -0.42, -0.1, -0.46, 0);
    s.bezierCurveTo(-0.48, 0.24, -0.26, 0.44, 0, 0.44);
    s.bezierCurveTo(0.26, 0.44, 0.48, 0.24, 0.46, 0);
    s.bezierCurveTo(0.42, -0.1, 0.24, -0.1, 0.13, -0.02);
    s.bezierCurveTo(0.09, -0.08, 0.1, -0.2, 0.07, -0.42);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 });
    for (let i = 0; i < g.attributes.uv.count; i++) {
        g.attributes.uv.setXY(i, g.attributes.position.getX(i) + 0.5, g.attributes.position.getY(i) + 0.5);
    }
    // A gentle warp, since roasted slices never stay flat.
    for (let i = 0; i < g.attributes.position.count; i++) {
        const x = g.attributes.position.getX(i);
        const y = g.attributes.position.getY(i);
        g.attributes.position.setZ(i, g.attributes.position.getZ(i) + 0.35 * x * x - 0.2 * x * y);
    }
    g.computeVertexNormals();
    g.rotateX(-PI / 2);
    g.scale(0.36, 0.36, 0.36);
    return g;
});

const parmesanGeometry = () => once('parmesan-g', () => sheet(10, 14, (u, v) => {
    const edge = 1 + 0.09 * sin(v * 9) + 0.04 * sin(v * 23);
    const taper = pow(sin(PI * (0.08 + v * 0.84)), 0.45);
    return [u * 0.085 * edge * taper, 0.02 + 0.035 * u * u + 0.05 * sin(v * 3.4), (v - 0.5) * 0.4 + 0.012 * sin(u * 5)];
}));

const courgetteGeometry = () => once('courgette-g', () => turned([
    [0, 0], [0.12, 0], [0.13, 0.012], [0.127, 0.03], [0.112, 0.034], [0.06, 0.029], [0, 0.028],
], 30));

const pepperGeometry = () => once('pepper-g', () => {
    const curve = new THREE.CatmullRomCurve3([[-0.2, 0, 0.06], [-0.1, 0.015, -0.03], [0.04, 0.02, -0.06], [0.16, 0.01, 0], [0.21, 0, 0.09]].map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, 26, 0.031, 8);
    g.scale(1, 0.75, 1);
    return g;
});

const splitTorus = (radius, tube, arc, flat) => {
    const g = new THREE.TorusGeometry(radius, tube, 10, 28, arc);
    g.rotateX(PI / 2);
    g.scale(1, flat, 1);
    return g;
};

/** Whole cherry tomatoes on their vine, used as a garnish beside the pizza. */
export function createTomatoVine() {
    const vine = new THREE.Group();
    const spots = [[-0.27, 0.16, 0.02, 0.2], [0.13, 0.17, 0.12, 0.21], [-0.12, 0.15, 0.36, 0.19], [0.3, 0.15, 0.42, 0.185], [0.05, 0.14, 0.66, 0.175], [-0.4, 0.14, 0.4, 0.165]];
    const stemMaterial = once('stem-m', () => standard({ color: '#4d7d28', roughness: 0.6, side: TWO }));
    const body = once('cherry-g', () => blob(1, 28, 0.03, 1.4, 5));
    const sepal = (angle) => {
        const g = sheet(2, 6, (u, v) => [u * 0.03 * sin(PI * (0.15 + v * 0.85)), 0.02 + 0.05 * v * (1 - v) * 4 - 0.05 * v, v * 0.15]);
        return g.rotateY(angle);
    };
    const calyx = once('calyx-g', () => merge([0, 1, 2, 3, 4].map((i) => sepal(i * 1.257))));
    const green = [];
    for (const [x, y, z, r] of spots) {
        const tomato = new THREE.Mesh(body, cherryMaterial());
        tomato.scale.set(r, r * 0.95, r);
        tomato.position.set(x, y, z);
        const top = new THREE.Vector3(x * 0.96, y + r * 0.93, z);
        green.push(calyx.clone().translate(top.x, top.y - 0.01, top.z));
        const joint = new THREE.Vector3(0, y + 0.24, z * 0.75);
        green.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(top, new THREE.Vector3(x * 0.6, y + 0.3, z), joint), 8, 0.011, 6));
        vine.add(tomato);
    }
    green.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.06, 0.36, -0.34], [0, 0.4, 0], [0.01, 0.4, 0.3], [0, 0.36, 0.52]].map((p) => new THREE.Vector3(...p))), 20, 0.019, 7));
    vine.add(new THREE.Mesh(merge(green), stemMaterial));
    return vine;
}

export const chilliMaterial = () => once('chilli-m', () => glossy({ color: '#c3170c', roughness: 0.25 }));

export function createChilli() {
    const geometry = once('chilli-g', () => {
        const curve = new THREE.CatmullRomCurve3([[0, 0, 0.42], [0.03, 0.02, 0.15], [-0.02, 0.03, -0.12], [-0.14, 0.05, -0.38]].map((p) => new THREE.Vector3(...p)));
        const g = new THREE.TubeGeometry(curve, 40, 0.07, 12);
        const centre = new THREE.Vector3();
        for (let i = 0; i <= 40; i++) {
            curve.getPointAt(i / 40, centre);
            const k = pow(sin(PI * pow(1 - i / 40, 1.6) * 0.5 + 0.02), 0.6) * (i < 3 ? 0.75 + i * 0.08 : 1);
            for (let j = 0; j <= 12; j++) {
                const n = i * 13 + j;
                const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position, n).sub(centre).multiplyScalar(k).add(centre);
                g.attributes.position.setXYZ(n, p.x, p.y, p.z);
            }
        }
        g.computeVertexNormals();
        return g;
    });
    const group = new THREE.Group();
    const stalk = new THREE.Mesh(
        once('stalk-g', () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0.4), new THREE.Vector3(0, 0.02, 0.5), new THREE.Vector3(0.07, 0.07, 0.57)), 8, 0.02, 7)),
        once('stem-m', () => standard({ color: '#4d7d28', roughness: 0.6, side: TWO })),
    );
    group.add(new THREE.Mesh(geometry, chilliMaterial()), stalk);
    return group;
}

export function createMushroom() {
    const cap = once('champignon-g', () => turned([
        [0, 0.02], [0.05, 0.0], [0.075, 0.05], [0.07, 0.17], [0.1, 0.18], [0.2, 0.16], [0.245, 0.19], [0.24, 0.25], [0.19, 0.33], [0.1, 0.38], [0, 0.39],
    ], 36));
    const mushroom = new THREE.Mesh(cap, once('champignon-m', () => standard({ color: '#e2cda8', roughness: 0.75 })));
    // Lying on its side, so the stem and the gills are visible.
    mushroom.rotation.x = 1.15;
    mushroom.position.y = 0.2;
    const group = new THREE.Group();
    return group.add(mushroom);
}

export function createOlive() {
    return new THREE.Mesh(once('olive-g', () => blob(0.15, 24, 0.03, 1, 2).scale(0.85, 0.85, 1.12)), oliveMaterial());
}
const oliveMaterial = () => once('olive-m', () => glossy({ color: '#1d1318', roughness: 0.3, clearcoat: 0.6 }));

export function createPistachio() {
    return new THREE.Mesh(once('nut-g', () => blob(0.09, 16, 0.06, 1.6, 9).scale(0.72, 0.62, 1.15)), once('nut-m', () => standard({ color: '#93a94a', roughness: 0.62 })));
}

export function createGarlic() {
    const g = once('clove-g', () => {
        const geometry = new THREE.SphereGeometry(0.14, 24, 18);
        const p = geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const t = Math.min(1, (p.getY(i) / 0.14 + 1) / 2);
            const k = pow(1 - t, 0.45) * 0.95 + 0.06;
            p.setXYZ(i, p.getX(i) * k * 1.1 + 0.05 * t * t, p.getY(i) * 1.45, p.getZ(i) * k * 0.85);
        }
        geometry.computeVertexNormals();
        return geometry.rotateX(PI / 2);
    });
    return new THREE.Mesh(g, once('clove-m', () => new THREE.MeshPhysicalMaterial({ color: '#f1e2c6', roughness: 0.45, clearcoat: 0.3 })));
}

/** Scattered toppings: geometry, material and how each one likes to lie. */
export const toppings = {
    basil: () => ({ geometry: basilGeometry(), material: leafMaterial('baked'), tilt: 0.28, tints: ['#8f9c58', '#a9b56a', '#75824a', '#c3cd86'] }),
    rocket: () => ({ geometry: rocketGeometry(), material: leafMaterial('fresh'), tilt: 0.55, tints: ['#ffffff', '#d3e3a9', '#a8c67e', '#e8f3c6'] }),
    garlic: () => ({
        geometry: once('sliver-g', () => blob(0.058, 18, 0.2, 1.1, 3).scale(1, 0.12, 0.8)),
        material: once('sliver-m', () => glossy({ color: '#fdf4de', roughness: 0.55, clearcoat: 0.2 })), tilt: 0.25, tints: ['#ffffff', '#fff3d6', '#f0cf94'],
    }),
    capers: () => ({
        geometry: once('caper-g', () => blob(0.031, 12, 0.14, 1.8, 6)),
        material: once('caper-m', () => glossy({ color: '#6d7434', roughness: 0.45, clearcoat: 0.5 })), tilt: 3, tints: ['#ffffff', '#c9c08a', '#9a9a62'],
    }),
    burrata: () => ({
        geometry: once('burrata-g', () => blob(0.2, 40, 0.24, 1.15, 11).scale(1, 0.5, 0.9)),
        material: once('burrata-m', () => glossy({ color: '#fffaf0', roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: '#8a7a64', emissiveIntensity: 0.35 })), tilt: 0.12, tints: ['#ffffff'],
    }),
    prosciutto: () => ({ geometry: prosciuttoGeometry(), material: once('prosciutto-m', () => new THREE.MeshPhysicalMaterial({ map: paint.prosciutto(), roughness: 0.38, clearcoat: 0.3, side: TWO })), tilt: 0.12, tints: ['#ffffff', '#ffe3dc'] }),
    cherry: () => ({ geometry: cherryHalfGeometry(), material: once('cherry-half-m', () => glossy({ map: paint.cherryHalf(), roughness: 0.3, clearcoat: 0.7 })), tilt: 0.3, tints: ['#ffffff', '#ffd9c4'] }),
    mushroom: () => ({ geometry: mushroomGeometry(), material: once('mushroom-m', () => standard({ map: paint.mushroom(), roughness: 0.55 })), tilt: 0.3, tints: ['#ffffff', '#e2c095', '#c89a66'] }),
    parmesan: () => ({ geometry: parmesanGeometry(), material: once('parmesan-m', () => standard({ color: '#fbeec4', roughness: 0.55, side: TWO, emissive: '#6a562c', emissiveIntensity: 0.3 })), tilt: 0.35, tints: ['#ffffff', '#fff0c9'] }),
    salami: () => ({ geometry: salamiGeometry(), material: once('salami-m', () => new THREE.MeshPhysicalMaterial({ map: paint.salami(), roughness: 0.48, clearcoat: 0.22, clearcoatRoughness: 0.35 })), tilt: 0.12, tints: ['#ffffff', '#ffd8c6', '#e8b8a8'] }),
    nduja: () => ({ geometry: once('nduja-g', () => blob(0.055, 16, 0.42, 2.2, 14).scale(1, 0.6, 1)), material: once('nduja-m', () => glossy({ color: '#b1290e', roughness: 0.4 })), tilt: 1, tints: ['#ffffff', '#ffb38a', '#c96a4a'] }),
    chilli: () => ({ geometry: once('chilli-ring-g', () => splitTorus(0.03, 0.0095, PI * 2, 1.1)), material: chilliMaterial(), tilt: 0.4, tints: ['#ffffff', '#ff9a7a'] }),
    courgette: () => ({ geometry: courgetteGeometry(), material: once('courgette-m', () => standard({ map: paint.courgette(), roughness: 0.42 })), tilt: 0.16, tints: ['#ffffff', '#f3e6bd'] }),
    pepper: () => ({ geometry: pepperGeometry(), material: once('pepper-m', () => glossy({ color: '#ffffff', roughness: 0.32, clearcoat: 0.6 })), tilt: 0.18, tints: ['#d3220f', '#f0a412', '#e0560f', '#c01a10'] }),
    olive: () => ({ geometry: once('olive-ring-g', () => splitTorus(0.045, 0.024, PI * 2, 0.95)), material: oliveMaterial(), tilt: 0.25, tints: ['#ffffff', '#ffd6e0'] }),
    onion: () => ({ geometry: once('onion-g', () => splitTorus(0.12, 0.0095, PI * 1.35, 1.7)), material: once('onion-m', () => new THREE.MeshPhysicalMaterial({ color: '#b04a86', roughness: 0.35, clearcoat: 0.5 })), tilt: 0.2, tints: ['#ffffff', '#ffd3ef', '#e6a6d0'] }),
    mortadella: () => ({ geometry: mortadellaGeometry(), material: once('mortadella-m', () => new THREE.MeshPhysicalMaterial({ map: paint.mortadella(), roughness: 0.42, clearcoat: 0.25, side: TWO })), tilt: 0.12, tints: ['#ffffff', '#ffeae4'] }),
    pistachio: () => ({ geometry: once('crumb-g', () => blob(0.021, 7, 0.35, 2, 4)), material: once('crumb-m', () => standard({ color: '#ffffff', roughness: 0.7 })), tilt: 3, tints: ['#8fa83f', '#a9b956', '#6f8a2f', '#b9a262', '#7c5f35'] }),
};
