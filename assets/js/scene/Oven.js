import * as THREE from 'three';
import { noiseGlsl } from './glsl.js';
import { noiseUniform } from './noise.js';
import { seeded } from '../core/random.js';
import { Pizza } from './food/Pizza.js';
import { OVEN } from './constants.js';

const bricksGlsl = /* glsl */ `
${noiseGlsl}
// x: mortar mask, y: brick id, z: grit
vec3 bricks(vec2 uv) {
    vec2 p = uv * vec2(8., 16.);
    p.x += .5 * mod(floor(p.y), 2.);
    vec2 id = floor(p), f = fract(p);
    vec2 edge = min(f, 1. - f) * vec2(2., 1.);
    float mortar = smoothstep(.05, .13, min(edge.x, edge.y) + (fbm(uv * 60.) - .5) * .07);
    return vec3(mortar, hash21(id + 2.3), fbm(uv * 45.));
}`;

/** Wood-fired oven: brick front, vaulted chamber, live fire and a pizza that bakes with the scroll. */
export class Oven extends THREE.Group {
    constructor(baker, quality, recipe) {
        super();
        this.position.set(OVEN.x, OVEN.y, OVEN.z);
        this.bake = 0;
        const { map, normalMap } = baker.bake({
            size: quality.woodTexture, extent: 0.5, strength: 0.5, wrap: THREE.RepeatWrapping,
            fragmentShader: `${bricksGlsl} void main() {
                vec3 b = bricks(vUv);
                vec3 c = mix(vec3(.42, .20, .13), vec3(.68, .38, .25), b.y) * (.7 + .6 * b.z);
                outColor = vec4(pow(mix(vec3(.30, .25, .21) * (.7 + .5 * b.z), c, b.x), vec3(2.2)), 1.);
                outData = vec4(b.x * .02 + b.z * .012, .92, 0., 1.);
            }`,
        });
        // Render-target textures cannot be cloned, so tiling is written into the UVs instead.
        const brick = (geometry, [x, y], options = {}) => {
            const { uv } = geometry.attributes;
            for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * x, uv.getY(i) * y);
            return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.92, ...options }));
        };

        this.brickMap = map;
        this.buildShell(brick);
        this.buildFire();

        this.pizza = new Pizza({ id: 'oven', recipe, baker, quality });
        this.pizza.position.set(0.25, 0.02, -0.75);
        this.pizza.scale.setScalar(0.92);
        this.makeBakeable(this.pizza.doughMaterial);
        this.add(this.pizza);
        this.buildPeel();
        this.setBake(0);
    }

    buildShell(brick) {
        const front = new THREE.Shape();
        front.moveTo(-4.6, -0.02);
        front.lineTo(-4.6, 0.6);
        front.bezierCurveTo(-4.4, 3.3, -2.2, 4.1, 0, 4.1);
        front.bezierCurveTo(2.2, 4.1, 4.4, 3.3, 4.6, 0.6);
        front.lineTo(4.6, -0.02);
        front.closePath();
        const mouth = new THREE.Path();
        mouth.moveTo(-1.75, -0.02);
        mouth.absellipse(0, 0, 1.75, 1.75, Math.PI, 0, true);
        mouth.lineTo(-1.75, -0.02);
        front.holes.push(mouth);
        const plaster = new THREE.MeshStandardMaterial({ color: '#8d7462', roughness: 0.95 });
        const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(front, { depth: 0.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 40 }), plaster);
        wall.position.z = -0.05;

        // Arch stones around the mouth.
        const count = 19;
        const stones = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.29, 0.62), new THREE.MeshStandardMaterial({ color: '#a9644a', roughness: 0.92, bumpMap: this.brickMap, bumpScale: 1.5 }), count);
        const random = seeded(5);
        const dummy = new THREE.Object3D();
        const tint = new THREE.Color();
        for (let i = 0; i < count; i++) {
            const angle = ((i + 0.5) / count) * Math.PI;
            dummy.position.set(Math.cos(angle) * 1.97, Math.sin(angle) * 1.97, 0.3 + random.range(-0.02, 0.03));
            dummy.rotation.set(0, 0, angle);
            dummy.updateMatrix();
            stones.setMatrixAt(i, dummy.matrix);
            stones.setColorAt(i, tint.set('#ffffff').multiplyScalar(random.range(0.75, 1.25)));
        }

        const chamber = brick(
            new THREE.SphereGeometry(2.75, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.68, 1),
            [4, 0.9], { side: THREE.BackSide, color: '#d8c0ae' },
        );
        chamber.position.z = -2.35;
        const throat = brick(new THREE.CylinderGeometry(1.76, 1.76, 0.6, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateZ(Math.PI), [1.4, 0.12], { side: THREE.DoubleSide });
        throat.position.z = 0.1;

        const floor = brick(new THREE.BoxGeometry(9.6, 0.5, 6.6), [1.5, 0.5], { color: '#e6d6c6' });
        floor.position.set(0, -0.25, -1.8);
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.26, 1.5), new THREE.MeshStandardMaterial({ color: '#4c4039', roughness: 0.6 }));
        ledge.position.set(0, -0.135, 1.3);
        const base = brick(new THREE.BoxGeometry(9.4, 4, 1), [2.2, 0.95], { color: '#a89488' });
        base.position.set(0, -2.26, 1.2);
        this.add(wall, stones, chamber, throat, floor, ledge, base);
    }

    buildFire() {
        this.time = { value: 0 };
        this.fire = new THREE.Group();
        this.fire.position.set(-1.05, 0, -2.9);

        const bark = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 1, emissive: '#ff4a0c', emissiveIntensity: 0.12 });
        [[-0.1, 0.16, 0.2, 0.5, 0.16], [0.28, 0.15, -0.1, -0.7, 0.15], [0.05, 0.4, 0.05, 1.25, 0.13], [-0.4, 0.14, -0.25, 1.0, 0.14]].forEach(([x, y, z, turn, r]) => {
            const log = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 1.5, 14).rotateZ(Math.PI / 2), bark);
            log.position.set(x, y, z);
            log.rotation.set(0, turn, 0.06);
            this.fire.add(log);
        });

        const embers = new THREE.Mesh(new THREE.CircleGeometry(1.15, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, uniforms: { uTime: this.time, uNoise: noiseUniform },
            vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: /* glsl */ `
                varying vec2 vUv; uniform float uTime; ${noiseGlsl}
                void main() {
                    vec2 c = cells(vUv * 17.);
                    float glow = (1. - smoothstep(.1, .55, c.x)) * max(0., .5 + .5 * sin(uTime * (.8 + c.y * 2.) + c.y * 30.));
                    float mask = 1. - smoothstep(.3, .5, length(vUv - .5) + (fbm(vUv * 9.) - .5) * .2);
                    vec3 color = mix(vec3(.05, .02, .015), vec3(1., .26, .03), glow);
                    gl_FragColor = vec4(color, mask);
                    #include <tonemapping_fragment>
                    #include <colorspace_fragment>
                }`,
        }));
        embers.position.y = 0.015;
        this.fire.add(embers);

        const flame = new THREE.PlaneGeometry(1.7, 2).translate(0, 1, 0);
        this.flames = [[0, 0, 0, 1], [-0.42, 0, -0.25, 0.78], [0.4, 0, -0.15, 0.72], [0.1, 0, 0.32, 0.55], [-0.2, 0.05, 0.38, 0.45]].map(([x, y, z, s], i) => {
            const mesh = new THREE.Mesh(flame, new THREE.ShaderMaterial({
                transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
                uniforms: { uTime: this.time, uNoise: noiseUniform, uOffset: { value: i * 7.31 } },
                vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
                fragmentShader: /* glsl */ `
                    varying vec2 vUv; uniform float uTime, uOffset; ${noiseGlsl}
                    void main() {
                        vec2 p = vUv;
                        float t = uTime * 1.5 + uOffset;
                        float lean = (fbm(vec2(p.y * 1.6 - t * .8, uOffset)) - .5) * p.y * .8;
                        float x = (p.x - .5 + lean) * 2.;
                        float n = fbm(vec2(x * 2.2 + uOffset, p.y * 2.1 - t * 1.5));
                        float lick = fbm(vec2(x * 5. + uOffset, p.y * 4. - t * 2.6));
                        float width = .82 * pow(1. - p.y, .55) * smoothstep(-.05, .14, p.y);
                        float body = width - abs(x) - (n * .62 + lick * .34) * (.25 + p.y * 1.0);
                        float a = smoothstep(0., .26, body);
                        float core = smoothstep(.10, .55, body);
                        vec3 color = mix(vec3(.62, .07, .01), vec3(.80, .27, .03), a);
                        color = mix(color, vec3(.95, .62, .24), core);
                        gl_FragColor = vec4(color, a * .85 * (1. - smoothstep(.75, 1., p.y)));
                        #include <tonemapping_fragment>
                        #include <colorspace_fragment>
                    }`,
            }));
            mesh.position.set(x, y + 0.12, z);
            mesh.scale.setScalar(s);
            this.fire.add(mesh);
            return mesh;
        });

        const sparkCount = 46;
        const random = seeded(3);
        const seeds = new Float32Array(sparkCount * 3).map(() => random());
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
        const sparks = new THREE.Points(geometry, new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: this.time },
            vertexShader: /* glsl */ `
                uniform float uTime; varying float vLife;
                void main() {
                    float life = fract(position.z + uTime * (.22 + position.x * .25));
                    vLife = life;
                    vec3 p = vec3((position.x - .5) * 1.1 + sin(life * 9. + position.y * 20.) * .22 * life, .2 + life * 1.55, (position.y - .5) * .8 + life * 1.7 * position.y);
                    vec4 view = modelViewMatrix * vec4(p, 1.);
                    gl_PointSize = (1. - life) * 34. / -view.z;
                    gl_Position = projectionMatrix * view;
                }`,
            fragmentShader: 'varying float vLife; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .55, .18, smoothstep(.5, .1, d) * (1. - vLife)); }',
        }));
        sparks.frustumCulled = false;
        this.fire.add(sparks);
        this.add(this.fire);

        // These live in the scene, not in this group: hiding a light would change the light count
        // and force every material to recompile in the middle of a scroll.
        this.glow = new THREE.PointLight('#ff9a55', 0, 14, 1.7);
        this.glow.position.set(-0.8, 1.05, -2.2).add(this.position);
        this.fill = new THREE.PointLight('#ffc894', 0, 11, 1.8);
        this.fill.position.set(0.9, 1.9, 3.2).add(this.position);
        this.lights = [this.glow, this.fill];
    }

    buildPeel() {
        const wood = new THREE.MeshStandardMaterial({ color: '#a8794c', roughness: 0.7 });
        this.peel = new THREE.Group();
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.03, 56), wood);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 5), wood);
        handle.position.z = 3.3;
        this.peel.add(blade, handle);
        this.peel.position.set(0.25, 0.02, 0);
        this.add(this.peel);
    }

    /** Blends the finished textures with a pale, raw version of the same dough. */
    makeBakeable(material) {
        this.bakeUniform = { value: 0 };
        material.onBeforeCompile = (shader) => {
            shader.uniforms.uBake = this.bakeUniform;
            shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', '#include <common>\nuniform float uBake;')
                .replace('#include <map_fragment>', /* glsl */ `
                    #include <map_fragment>
                    {
                        float radius = length(vMapUv - .5) * 2.4;
                        float rim = smoothstep(.77, .84, radius);
                        float light = dot(diffuseColor.rgb, vec3(.3, .6, .1));
                        vec3 dough = vec3(.80, .69, .50) * (.86 + light * .35);
                        vec3 wetSauce = diffuseColor.rgb * vec3(1.18, .95, .9);
                        // Pale parts colour first, char arrives last.
                        float arrive = smoothstep(mix(.55, .08, smoothstep(.03, .4, light)), 1., uBake);
                        diffuseColor.rgb = mix(mix(wetSauce, dough, rim), diffuseColor.rgb, mix(uBake, arrive, rim));
                    }`);
        };
    }

    /** 0: raw on the peel at the door, 1: ninety seconds later. */
    setBake(t) {
        this.bake = t;
        const slide = THREE.MathUtils.smoothstep(t, 0, 0.16);
        const cooked = THREE.MathUtils.smoothstep(t, 0.16, 1);
        this.bakeUniform.value = cooked;
        this.pizza.position.z = THREE.MathUtils.lerp(1.0, -1.05, slide);
        this.pizza.position.y = THREE.MathUtils.lerp(0.05, 0.02, slide);
        this.pizza.dough.scale.y = THREE.MathUtils.lerp(0.55, 1.12, cooked);
        this.pizza.rotation.y = cooked * 2.4;
        const leave = THREE.MathUtils.smoothstep(t, 0.15, 0.27);
        this.peel.position.z = this.pizza.position.z + leave * 5.5;
        this.peel.visible = leave < 1;
    }

    update(time, camera, strength) {
        this.time.value = time;
        const flicker = 0.82 + 0.12 * Math.sin(time * 11) * Math.sin(time * 7.3) + 0.08 * Math.sin(time * 23.7);
        this.glow.intensity = 46 * flicker * strength;
        this.fill.intensity = 15 * flicker * strength;
        for (const flame of this.flames) {
            flame.rotation.y = Math.atan2(camera.position.x - this.position.x - this.fire.position.x, camera.position.z - this.position.z - this.fire.position.z);
        }
    }
}
