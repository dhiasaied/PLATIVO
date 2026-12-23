import * as THREE from 'three';
import gsap from 'gsap';
import { basilGeometry, rocketGeometry, leafMaterial, createTomatoVine, createChilli, createMushroom, createOlive, createPistachio, createGarlic } from './food/ingredients.js';
import { recipes } from './food/recipes.js';
import { ORBIT } from './constants.js';

const makers = {
    basil: () => new THREE.Mesh(basilGeometry(), leafMaterial('fresh')),
    rocket: () => new THREE.Mesh(rocketGeometry(), leafMaterial('fresh')),
    vine: createTomatoVine,
    chilli: createChilli,
    mushroom: createMushroom,
    olive: createOlive,
    pistachio: createPistachio,
    garlic: createGarlic,
};
const floats = new Set(['basil', 'rocket']);

/** Fresh ingredients that gather around whichever pizza is at the front. */
export class Garnish extends THREE.Group {
    constructor() {
        super();
        this.position.z = -ORBIT;
        this.sets = new Map();
        this.current = null;
        this.sway = 1;
    }

    build(id) {
        const set = recipes[id].garnish.map(([kind, x, z, y, scale, turn], i) => {
            const holder = new THREE.Group();
            const item = makers[kind]();
            item.traverse((o) => { o.castShadow = o.receiveShadow = true; });
            holder.add(item);
            holder.visible = false;
            holder.userData = { home: new THREE.Vector3(x, y, z), scale, turn, floats: floats.has(kind), phase: i * 1.9, shown: 0 };
            this.add(holder);
            return holder;
        });
        this.sets.set(id, set);
    }

    show(id) {
        if (this.current === id) return;
        this.sets.get(this.current)?.forEach((item, i) => this.move(item, 0, i, 0.45, 'power2.in'));
        this.current = id;
        this.sets.get(id)?.forEach((item, i) => this.move(item, 1, i, 1.15, 'expo.out', 0.1));
    }

    move(item, to, i, duration, ease, delay = 0) {
        if (to) item.visible = true;
        gsap.to(item.userData, {
            shown: to, duration, ease, delay: delay + i * 0.05, overwrite: true,
            onComplete: () => { if (!to) item.visible = false; },
        });
    }

    update(time, pointer) {
        for (const set of this.sets.values()) {
            for (const item of set) {
                if (!item.visible) continue;
                const { home, scale, turn, phase, shown } = item.userData;
                const away = 1 - shown;
                const drift = item.userData.floats ? this.sway : 0;
                const depth = home.y * 0.35;
                item.position.set(
                    home.x * (1 + away * 1.3) + pointer.x * depth,
                    home.y + away * 1.6 + Math.sin(time * 0.9 + phase) * 0.045 * drift,
                    home.z * (1 + away * 0.9) - pointer.y * depth,
                );
                item.rotation.set(
                    0.12 * drift * Math.sin(time * 0.7 + phase) + (item.userData.floats ? 0.3 : 0),
                    turn + away * 2.4 + 0.1 * drift * Math.sin(time * 0.5 + phase),
                    0.12 * drift * Math.cos(time * 0.6 + phase),
                );
                item.scale.setScalar(Math.max(0.0001, scale * shown));
            }
        }
    }
}
