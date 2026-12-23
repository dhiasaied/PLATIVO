import * as THREE from 'three';
import { ORBIT, OVEN } from './constants.js';

const RAD = Math.PI / 180;
const FOV = 28;

/** Places the camera so that `height` world units fill the frame around `target`. */
function pose(target, height, elevation, shiftX, shiftY) {
    const distance = height / 2 / Math.tan((FOV / 2) * RAD);
    const position = new THREE.Vector3(0, Math.sin(elevation * RAD), Math.cos(elevation * RAD)).multiplyScalar(distance).add(target);
    return { position, target, shiftX, shiftY };
}

/**
 * The camera follows a track of stations (0 wheel, 1 oven, 2 inside the oven, 3 retreat, 4 whole table).
 * Scroll moves it along the track; opening a dish blends it towards a closer view.
 */
export class CameraRig {
    constructor() {
        this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 160);
        this.track = 0;
        this.focus = 0;
        this.intro = 0;
        this.pointer = new THREE.Vector2();
        this.eased = new THREE.Vector2();
        this.position = new THREE.Vector3();
        this.target = new THREE.Vector3();
        this.resize(1, 1);
    }

    resize(width, height) {
        this.width = width;
        this.height = height;
        const aspect = width / height;
        this.portrait = aspect < 0.9;
        const fit = (units) => units / aspect;
        const front = new THREE.Vector3(0, 0.05, -ORBIT);
        const oven = new THREE.Vector3(OVEN.x, OVEN.y + 1.05, OVEN.z);

        this.stations = this.portrait
            ? [
                pose(front, Math.max(4.4, fit(2.65)), 62, 0, 0.17),
                pose(oven, Math.max(6.4, fit(5.2)), 12, 0, -0.17),
                pose(oven.clone().add(new THREE.Vector3(0, -0.45, -0.6)), Math.max(4.4, fit(3.5)), 17, 0, -0.17),
                pose(oven, fit(9), 14, 0, 0),
                pose(new THREE.Vector3(0, 0, 0.6), Math.max(40, fit(19.5)), 66, 0, 0.24),
            ]
            : [
                pose(front, 3.45, 62, Math.min(0.15, 0.09 * aspect), 0.0),
                pose(oven, 6.2, 9, 0.19, 0.0),
                pose(oven.clone().add(new THREE.Vector3(0, -0.4, -0.6)), 3.7, 16, 0.19, -0.02),
                pose(oven, 9, 14, 0.1, 0),
                pose(new THREE.Vector3(0, 0, 0.3), Math.max(20, fit(30)), 60, 0.2, 0),
            ];
        this.closeUp = this.portrait
            ? pose(front.clone().setY(0.15), Math.max(5, fit(2.7)), 48, 0, 0.3)
            : pose(front.clone().setY(0.2), 3.5, 46, -0.19, 0);
        this.overhead = pose(front, this.stations[0].position.length() > 14 ? 14 : 11, 82, 0, 0);

        this.camera.aspect = aspect;
        this.update(0);
    }

    blend(a, b, t, out) {
        out.position.lerpVectors(a.position, b.position, t);
        out.target.lerpVectors(a.target, b.target, t);
        out.shiftX = a.shiftX + (b.shiftX - a.shiftX) * t;
        out.shiftY = a.shiftY + (b.shiftY - a.shiftY) * t;
        return out;
    }

    update(delta) {
        const last = this.stations.length - 1;
        const i = Math.min(last - 1, Math.floor(this.track));
        const t = THREE.MathUtils.smootherstep(this.track - i, 0, 1);
        const view = this.blend(this.stations[i], this.stations[i + 1], t, { position: this.position, target: this.target });
        if (this.focus > 0) this.blend({ ...view, position: view.position.clone(), target: view.target.clone() }, this.closeUp, this.focus, view);
        if (this.intro > 0) this.blend({ ...view, position: view.position.clone(), target: view.target.clone() }, this.overhead, this.intro, view);

        this.eased.lerp(this.pointer, 1 - Math.exp(-delta * 4));
        const { camera } = this;
        camera.position.copy(view.position);
        camera.position.x += this.eased.x * 0.32;
        camera.position.y -= this.eased.y * 0.18;
        camera.setViewOffset(this.width, this.height, -view.shiftX * this.width, view.shiftY * this.height, this.width, this.height);
        camera.lookAt(view.target);
        camera.updateMatrixWorld();
    }
}
