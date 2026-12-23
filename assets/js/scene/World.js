import * as THREE from 'three';
import gsap from 'gsap';
import { quality, tier, reducedMotion } from '../core/quality.js';
import { TextureBaker } from './TextureBaker.js';
import { createWood } from './wood.js';
import { Wheel, createTable } from './Wheel.js';
import { Pizza } from './food/Pizza.js';
import { recipes } from './food/recipes.js';
import { Garnish } from './Garnish.js';
import { Steam } from './Steam.js';
import { Oven } from './Oven.js';
import { PlaceSettings } from './PlaceSettings.js';
import { CameraRig } from './CameraRig.js';
import { ORBIT } from './constants.js';

const { clamp, smoothstep, lerp } = THREE.MathUtils;
const BACKGROUND = '#15110e';
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Owns the renderer and everything in the scene. The UI only talks to its public methods. */
export class World {
    constructor(canvas, { ids, lettering, maxGuests }) {
        this.ids = ids;
        this.lettering = lettering;
        this.maxGuests = maxGuests;
        this.step = (Math.PI * 2) / ids.length;
        this.progress = 0;
        this.spin = 0;
        this.paused = false;
        this.time = 0;
        this.portion = 1;

        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
        this.renderer.toneMapping = THREE.NeutralToneMapping;
        this.renderer.toneMappingExposure = 1.12;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.shadowMap.autoUpdate = false;
        this.pixelRatio = Math.min(window.devicePixelRatio || 1, quality.pixelRatio);

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(BACKGROUND);
        this.rig = new CameraRig();
        this.raycaster = new THREE.Raycaster();
        this.resize();
    }

    /** Builds the scene in small steps so the page stays responsive while loading. */
    async build(onProgress) {
        const steps = this.ids.length + 3;
        let done = 0;
        const advance = async () => { onProgress(++done / steps); await nextFrame(); };

        this.baker = new TextureBaker(this.renderer);
        this.addLights();
        const wood = createWood(this.baker, quality.woodTexture);
        this.table = createTable(wood);
        this.wheel = new Wheel(wood, this.lettering);
        this.garnish = new Garnish();
        this.garnish.sway = reducedMotion.matches ? 0 : 1;
        this.steam = new Steam();
        this.steam.position.z = -ORBIT;
        this.places = new PlaceSettings(this.maxGuests);
        this.scene.add(this.table, this.wheel, this.garnish, this.steam, this.places);
        await advance();

        for (const [i, id] of this.ids.entries()) {
            this.wheel.addPizza(new Pizza({ id, recipe: recipes[id], baker: this.baker, quality }), i, this.ids.length);
            this.garnish.build(id);
            await advance();
        }
        this.oven = new Oven(this.baker, quality, recipes.marinara);
        this.scene.add(this.oven, ...this.oven.lights);
        await advance();

        this.baker.dispose();
        await this.renderer.compileAsync(this.scene, this.rig.camera);
        await advance();
    }

    addLights() {
        this.scene.environment = this.createEnvironment();
        this.scene.environmentIntensity = 0.5;
        this.key = new THREE.SpotLight('#ffe9cf', 520, 0, 0.42, 0.9, 2);
        this.key.position.set(-2.6, 11, -8.6);
        this.key.target.position.set(0, 0, -ORBIT + 0.4);
        this.key.castShadow = true;
        this.key.shadow.mapSize.setScalar(quality.shadow);
        this.key.shadow.camera.near = 3;
        this.key.shadow.camera.far = 40;
        this.key.shadow.bias = -0.0004;
        this.key.shadow.normalBias = 0.012;
        this.key.shadow.radius = 5;
        this.scene.add(this.key, this.key.target);
    }

    /** A dark room with three soft boxes, which is what gives sauce and glaze their highlights. */
    createEnvironment() {
        const room = new THREE.Scene();
        room.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: '#2a201a', side: THREE.BackSide })));
        const box = (color, power, size, position) => {
            const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
            mesh.position.set(...position);
            mesh.lookAt(0, 0, 0);
            room.add(mesh);
        };
        box('#fff1dc', 9, [7, 3], [-3, 5.5, -6]);
        box('#ffd9b0', 4, [3, 5], [8, 4, 1]);
        box('#cfe0ff', 2.2, [4, 3], [-8, 3, 4]);
        const generator = new THREE.PMREMGenerator(this.renderer);
        const { texture } = generator.fromScene(room, 0.03);
        generator.dispose();
        return texture;
    }

    /** Renders each finished pizza from above and returns { id: dataUrl } for the written menu. */
    thumbnails(size = 160) {
        const { renderer, scene } = this;
        const camera = new THREE.PerspectiveCamera(20, 1, 0.5, 30);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d');
        const background = scene.background;
        const hidden = [this.table, this.garnish, this.steam, this.places, this.oven, ...this.wheel.children];
        const visibility = hidden.map((object) => object.visible);
        hidden.forEach((object) => { object.visible = false; });
        scene.background = null;
        renderer.setPixelRatio(1);
        renderer.setSize(size, size, false);
        const images = {};
        for (const pizza of this.wheel.pizzas) {
            pizza.visible = true;
            this.wheel.rotation.y = pizza.userData.index * this.step;
            camera.position.set(0, 6.3, -ORBIT + 0.01);
            camera.lookAt(0, 0, -ORBIT);
            renderer.shadowMap.needsUpdate = true;
            renderer.render(scene, camera);
            context.clearRect(0, 0, size, size);
            context.drawImage(renderer.domElement, 0, 0, size, size);
            images[pizza.pizzaId] = canvas.toDataURL('image/png');
            pizza.visible = false;
        }
        hidden.forEach((object, i) => { object.visible = visibility[i]; });
        scene.background = background;
        this.resize();
        return images;
    }

    resize() {
        const width = window.innerWidth;
        const height = this.renderer.domElement.clientHeight || window.innerHeight;
        this.renderer.setPixelRatio(this.pixelRatio);
        this.renderer.setSize(width, height, false);
        this.rig.resize(width, height);
    }

    get index() {
        return clamp(Math.round(this.progress), 0, this.ids.length - 1);
    }

    get activePizza() {
        return this.wheel.pizzas[this.index];
    }

    setPointer(x, y) {
        this.rig.pointer.set(x, y);
    }

    /** Opening move: the camera drops from overhead while the wheel spins into place. */
    playIntro() {
        if (reducedMotion.matches) {
            this.steam.uniforms.uAmount.value = 0.16;
            this.garnish.show(this.ids[this.index]);
            return;
        }
        this.rig.intro = 1;
        this.spin = -Math.PI * 1.15;
        gsap.timeline()
            .to(this.rig, { intro: 0, duration: 2.6, ease: 'expo.inOut' }, 0)
            .to(this, { spin: 0, duration: 2.7, ease: 'power3.inOut' }, 0)
            .add(() => this.garnish.show(this.ids[this.index]), 1.75)
            .to(this.steam.uniforms.uAmount, { value: 0.22, duration: 2 }, 2);
    }

    openDish() {
        gsap.to(this.rig, { focus: 1, duration: 1.3, ease: 'expo.inOut' });
        const pizza = this.activePizza;
        pizza.explode(1);
        this.settle = gsap.delayedCall(1.7, () => pizza.explode(0));
    }

    closeDish() {
        this.settle?.kill();
        this.activePizza.explode(0);
        gsap.to(this.activePizza.rotation, { y: 0, duration: 1.1, ease: 'power3.inOut' });
        gsap.to(this.rig, { focus: 0, duration: 1.1, ease: 'expo.inOut' });
        this.setPortion(1);
    }

    liftIngredient(key) {
        this.settle?.kill();
        this.activePizza.lift(key);
    }

    turnDish(radians) {
        this.activePizza.rotation.y += radians;
    }

    setPortion(scale) {
        gsap.to(this, { portion: scale, duration: 0.7, ease: 'back.out(1.8)', overwrite: 'auto' });
    }

    /** The active pizza jumps and turns once when it is added to the order. */
    celebrate() {
        const pizza = this.activePizza;
        this.settle?.kill();
        pizza.explode(0);
        gsap.timeline()
            .to(pizza.position, { y: 0.75, duration: 0.38, ease: 'power2.out' })
            .to(pizza.position, { y: 0, duration: 0.55, ease: 'bounce.out' })
            .to(pizza.rotation, { y: '+=6.2832', duration: 0.93, ease: 'power2.inOut' }, 0);
    }

    /** Index of the pizza under the pointer, or -1. */
    pick(x, y) {
        this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.rig.camera);
        const centre = new THREE.Vector3();
        let best = -1;
        let nearest = Infinity;
        for (const pizza of this.wheel.pizzas) {
            if (!pizza.visible) continue;
            pizza.getWorldPosition(centre);
            const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -centre.y - 0.08);
            const hit = this.raycaster.ray.intersectPlane(plane, new THREE.Vector3());
            const distance = hit ? hit.distanceTo(centre) : Infinity;
            if (distance < pizza.scale.x && distance < nearest) {
                nearest = distance;
                best = pizza.userData.index;
            }
        }
        return best;
    }

    update(delta) {
        this.time += delta;
        const { rig, wheel, time } = this;
        this.moving = tier !== 'low' && (Math.abs(this.progress - (this.lastProgress ?? 0)) > 1e-4 || rig.intro > 0);
        this.lastProgress = this.progress;
        const track = rig.track;
        const nearWheel = track < 0.75;
        const nearTable = track > 3;
        const nearOven = track > 0.12 && track < 3.9;
        const overview = smoothstep(track, 3, 4);

        wheel.visible = this.table.visible = nearWheel || nearTable;
        this.oven.visible = nearOven;
        this.places.visible = nearTable;

        const idle = overview > 0 && !reducedMotion.matches ? overview * time * 0.05 : 0;
        wheel.rotation.y = this.progress * this.step + this.spin + idle;
        const count = this.ids.length;
        for (const pizza of wheel.pizzas) {
            let away = Math.abs(pizza.userData.index - this.progress);
            away = Math.min(away, count - away);
            const active = 1 - smoothstep(away, 0.05, 1);
            const front = lerp(0.8, 1, active) * (active > 0.5 ? this.portion : 1);
            pizza.scale.setScalar(lerp(front, 1.02, overview));
            pizza.visible = nearTable || rig.intro > 0 || this.spin !== 0 || away < 1.6;
        }

        const presence = 1 - smoothstep(track, 0.1, 0.6);
        this.garnish.visible = presence > 0;
        this.steam.visible = presence > 0;
        if (nearWheel && rig.intro === 0) {
            const settled = Math.abs(this.progress - this.index) < 0.32 && rig.focus < 0.5;
            this.garnish.show(settled ? this.ids[this.index] : null);
        }
        if (this.garnish.visible) this.garnish.update(time, rig.eased);
        this.places.update();

        // The key light widens and climbs for the view of the whole table.
        this.key.position.set(lerp(-2.6, -5, overview), lerp(11, 21, overview), lerp(-8.6, -9, overview));
        this.key.target.position.z = lerp(-ORBIT + 0.4, 0, overview);
        this.key.angle = lerp(0.42, 0.52, overview);
        this.key.intensity = lerp(520, 3000, overview) * (nearWheel || nearTable ? 1 : 0);

        rig.update(delta);
        if (this.steam.visible) this.steam.update(time, rig.camera);
        if (nearOven) this.oven.update(time, rig.camera, smoothstep(track, 0.12, 0.6) * (1 - smoothstep(track, 3.4, 3.9)));
    }

    render(delta) {
        if (this.paused || document.hidden) return;
        this.update(Math.min(delta, 0.05));
        this.frame = (this.frame ?? 0) + 1;
        this.renderer.shadowMap.needsUpdate = this.wheel.visible && (this.frame % 2 === 0 || this.moving);
        this.renderer.render(this.scene, this.rig.camera);
        this.watchPerformance(delta);
    }

    /** Lowers the resolution, never the content, when a device cannot keep up. */
    watchPerformance(delta) {
        this.slow = (this.slow ?? 0) * 0.95 + delta * 0.05;
        if (this.frame > 90 && this.slow > 1 / 38 && this.pixelRatio > 0.8) {
            this.pixelRatio = Math.max(0.8, this.pixelRatio * 0.85);
            this.frame = 0;
            this.slow = 0;
            this.resize();
        }
    }
}
