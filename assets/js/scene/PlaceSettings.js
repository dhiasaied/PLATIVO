import * as THREE from 'three';
import gsap from 'gsap';
import { TABLE_RADIUS, TABLE_Y } from './constants.js';

const RADIUS = 7.3;

/** Plates, glasses, cutlery and stools: one of each per guest in the booking form. */
export class PlaceSettings extends THREE.Group {
    constructor(max) {
        super();
        this.max = max;
        this.guests = 0;
        this.seats = Array.from({ length: max }, () => ({ angle: Math.PI, shown: 0 }));
        const lathe = (points, segments = 48) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);

        const parts = [
            // Plate
            [lathe([[0.45, 0], [0.5, 0.02], [0.86, 0.1], [0.9, 0.13], [0.86, 0.13], [0.55, 0.055], [0, 0.045]]), new THREE.MeshPhysicalMaterial({ color: '#efe6d8', roughness: 0.35, clearcoat: 0.6 }), 0, 0, 0],
            // Napkin
            [new THREE.BoxGeometry(0.42, 0.035, 0.95), new THREE.MeshStandardMaterial({ color: '#b8372c', roughness: 0.95 }), -1.25, 0.02, 0],
            // Fork and knife, simplified to their silhouettes
            [cutlery(), new THREE.MeshStandardMaterial({ color: '#d8d3cb', roughness: 0.28, metalness: 0.95 }), 0, 0.045, 0],
            // Glass
            [lathe([[0, 0], [0.19, 0], [0.24, 0.62], [0.225, 0.62], [0.178, 0.04], [0, 0.04]], 32), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, side: THREE.DoubleSide }), 0.72, 0, -1.02],
            // Stool
            [lathe([[0, -0.3], [0.8, -0.3], [0.9, -0.2], [0.88, -0.05], [0.72, 0.02], [0, 0.04]].map(([r, y]) => [r, y])), new THREE.MeshStandardMaterial({ color: '#7d4a30', roughness: 0.7 }), 0, -0.9, TABLE_RADIUS - RADIUS + 0.75],
        ];
        this.parts = parts.map(([geometry, material, x, y, z]) => {
            const mesh = new THREE.InstancedMesh(geometry, material, max);
            mesh.castShadow = mesh.receiveShadow = true;
            mesh.frustumCulled = false;
            mesh.userData.offset = new THREE.Vector3(x, y, z);
            this.add(mesh);
            return mesh;
        });
        this.visible = false;
        this.write();
    }

    set(count) {
        if (count === this.guests) return;
        this.guests = count;
        this.seats.forEach((seat, i) => gsap.to(seat, {
            shown: i < count ? 1 : 0,
            angle: i < count ? (i / count) * Math.PI * 2 : seat.angle,
            duration: 0.8, ease: 'power3.out', overwrite: true,
            onUpdate: () => { this.dirty = true; },
        }));
    }

    update() {
        if (!this.dirty) return;
        this.dirty = false;
        this.write();
    }

    write() {
        const seatMatrix = new THREE.Object3D();
        const local = new THREE.Matrix4();
        this.seats.forEach(({ angle, shown }, i) => {
            seatMatrix.position.set(Math.sin(angle) * RADIUS, TABLE_Y + (1 - shown) * 1.2, Math.cos(angle) * RADIUS);
            seatMatrix.rotation.y = angle;
            seatMatrix.scale.setScalar(Math.max(0.0001, shown));
            seatMatrix.updateMatrix();
            for (const mesh of this.parts) {
                const { x, y, z } = mesh.userData.offset;
                mesh.setMatrixAt(i, local.multiplyMatrices(seatMatrix.matrix, new THREE.Matrix4().makeTranslation(x, y, z)));
            }
        });
        this.parts.forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
    }
}

function cutlery() {
    const shape = new THREE.Shape();
    // Knife, on the right of the plate
    shape.moveTo(1.12, 0.5); shape.lineTo(1.2, 0.5); shape.lineTo(1.19, -0.05); shape.lineTo(1.23, -0.5); shape.quadraticCurveTo(1.12, -0.55, 1.12, -0.1);
    shape.closePath();
    // Fork, resting on the napkin
    const fork = new THREE.Shape();
    fork.moveTo(-1.28, 0.42); fork.lineTo(-1.22, 0.42); fork.lineTo(-1.225, -0.1); fork.lineTo(-1.17, -0.2);
    fork.lineTo(-1.17, -0.46); fork.lineTo(-1.2, -0.46); fork.lineTo(-1.21, -0.26); fork.lineTo(-1.235, -0.26); fork.lineTo(-1.235, -0.46);
    fork.lineTo(-1.265, -0.46); fork.lineTo(-1.265, -0.26); fork.lineTo(-1.29, -0.26); fork.lineTo(-1.3, -0.46); fork.lineTo(-1.33, -0.46);
    fork.lineTo(-1.33, -0.2); fork.lineTo(-1.275, -0.1);
    fork.closePath();
    const geometry = new THREE.ExtrudeGeometry([shape, fork], { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
    return geometry.rotateX(Math.PI / 2);
}
