import * as THREE from 'three';
import gsap from 'gsap';
import { seeded } from '../../core/random.js';
import { bakeDough, createDoughGeometry } from './dough.js';
import { toppings } from './ingredients.js';

const SURFACE = 0.062;

/** A complete pizza: one displaced dough mesh plus one instanced mesh per ingredient. */
export class Pizza extends THREE.Group {
    constructor({ id, recipe, baker, quality }) {
        super();
        this.pizzaId = id;
        this.ingredients = new Map();
        const random = seeded(Math.round(recipe.seed * 1000));

        const { map, data, normalMap } = bakeDough(baker, quality.foodTexture, recipe, random);
        this.doughMaterial = new THREE.MeshStandardMaterial({
            map, normalMap,
            roughnessMap: data, roughness: 1, metalness: 0,
            displacementMap: data, displacementScale: 1,
            envMapIntensity: 0.75,
        });
        this.dough = new THREE.Mesh(createDoughGeometry(quality.rings, quality.segments, random), this.doughMaterial);
        this.dough.castShadow = true;
        this.dough.receiveShadow = true;
        this.add(this.dough);

        Object.entries(recipe.layers).forEach(([key, layer]) => this.addLayer(key, layer, random));
    }

    addLayer(key, layer, random) {
        const { geometry, material, tilt, tints } = toppings[key]();
        const spots = scatter(layer, random);
        const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        spots.forEach(([x, z], i) => {
            const r = Math.hypot(x, z);
            const size = random.range(...layer.size) * (i === 0 && layer.centre ? layer.centre : 1);
            dummy.position.set(x, SURFACE + (layer.lift ?? 0.005) * random.range(0.8, 1.2) + Math.max(0, r - 0.64) * 0.25, z);
            dummy.rotation.set(random.range(-tilt, tilt), random() * Math.PI * 2, random.range(-tilt, tilt));
            dummy.scale.setScalar(size);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
            mesh.setColorAt(i, color.set(random.pick(tints)));
        });
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        // The bounding sphere must also cover the lifted position.
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 1.3);
        this.ingredients.set(key, mesh);
        this.add(mesh);
    }

    /** Shows one ingredient on its own, floating above the base; null drops everything back on. */
    lift(key) {
        for (const [name, mesh] of this.ingredients) {
            const chosen = name === key;
            if (!key && !mesh.visible) mesh.position.y = 0.6;
            mesh.visible = !key || chosen;
            gsap.to(mesh.position, { y: chosen ? 0.34 : 0, duration: 0.7, ease: chosen ? 'back.out(1.6)' : 'bounce.out', overwrite: true });
        }
    }

    /** Opens the pizza like an exploded drawing, one ingredient above the other. */
    explode(amount) {
        let level = 1;
        for (const mesh of this.ingredients.values()) {
            mesh.visible = true;
            gsap.to(mesh.position, { y: amount * level * 0.17, duration: 0.9, ease: 'power3.inOut', overwrite: true });
            level++;
        }
    }
}

function scatter({ count, radius, gap, centre }, random) {
    const spots = centre ? [[random.range(-0.04, 0.04), random.range(-0.04, 0.04)]] : [];
    let distance = gap;
    for (let tries = 0; spots.length < count && tries < 6000; tries++) {
        if (tries % 400 === 399) distance *= 0.9;
        const angle = random() * Math.PI * 2;
        const r = Math.sqrt(random()) * radius;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        if (spots.every(([a, b]) => (a - x) ** 2 + (b - z) ** 2 > distance ** 2)) spots.push([x, z]);
    }
    return spots;
}
