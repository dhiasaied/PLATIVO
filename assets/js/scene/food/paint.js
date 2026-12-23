import * as THREE from 'three';
import { seeded } from '../../core/random.js';

/** Hand-painted canvas textures for the ingredients. */
function canvasTexture(width, height, draw, { color = true } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const texture = new THREE.CanvasTexture(canvas);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

function speckle(c, w, h, count, colors, [min, max], random) {
    for (let i = 0; i < count; i++) {
        c.fillStyle = random.pick(colors);
        c.beginPath();
        c.ellipse(random() * w, random() * h, random.range(min, max), random.range(min, max), random() * 3, 0, 7);
        c.fill();
    }
}

function veins(c, w, h, stroke, midWidth, sideWidth) {
    c.strokeStyle = stroke;
    c.lineCap = 'round';
    c.lineWidth = midWidth;
    c.beginPath();
    c.moveTo(w / 2, h);
    c.lineTo(w / 2, h * 0.03);
    c.stroke();
    for (let i = 0; i < 7; i++) {
        const y = h * (0.9 - i * 0.12);
        for (const side of [-1, 1]) {
            c.lineWidth = sideWidth;
            c.beginPath();
            c.moveTo(w / 2, y);
            c.quadraticCurveTo(w / 2 + side * w * 0.25, y - h * 0.05, w / 2 + side * w * 0.47, y - h * 0.2);
            c.stroke();
            c.lineWidth = sideWidth * 0.5;
            c.beginPath();
            c.moveTo(w / 2 + side * w * 0.2, y - h * 0.045);
            c.quadraticCurveTo(w / 2 + side * w * 0.3, y - h * 0.01, w / 2 + side * w * 0.42, y - h * 0.03);
            c.stroke();
        }
    }
}

export const leafColor = () => canvasTexture(256, 512, (c, w, h) => {
    const random = seeded(4);
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#2f7d1f'); g.addColorStop(0.48, '#5aa838'); g.addColorStop(0.52, '#64b13f'); g.addColorStop(1, '#2c741d');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.12;
    speckle(c, w, h, 700, ['#1e5413', '#8ccf5c', '#3f8f2a'], [2, 12], random);
    c.globalAlpha = 1;
    c.filter = 'blur(2px)';
    veins(c, w, h, 'rgba(176,220,120,.75)', 7, 3.4);
    c.filter = 'none';
});

export const leafRelief = () => canvasTexture(256, 512, (c, w, h) => {
    c.fillStyle = '#999';
    c.fillRect(0, 0, w, h);
    c.filter = 'blur(5px)';
    veins(c, w, h, '#111', 14, 9);
    c.filter = 'none';
}, { color: false });

export const prosciutto = () => canvasTexture(256, 512, (c, w, h) => {
    const random = seeded(8);
    c.fillStyle = '#b3403a';
    c.fillRect(0, 0, w, h);
    c.filter = 'blur(3px)';
    for (let i = 0; i < 46; i++) {
        c.strokeStyle = random.pick(['rgba(246,205,190,.55)', 'rgba(140,34,36,.5)', 'rgba(214,106,92,.6)']);
        c.lineWidth = random.range(2, 13);
        const x = random() * w;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + random.range(-60, 60), h * 0.3, x + random.range(-60, 60), h * 0.7, x + random.range(-40, 40), h);
        c.stroke();
    }
    c.fillStyle = 'rgba(252,232,218,.95)';
    c.fillRect(0, 0, w * 0.13, h);
    c.filter = 'none';
});

export const mortadella = () => canvasTexture(512, 512, (c, w, h) => {
    const random = seeded(12);
    c.fillStyle = '#e9a196';
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.2;
    speckle(c, w, h, 900, ['#f6c5ba', '#d7857a'], [2, 8], random);
    c.globalAlpha = 1;
    speckle(c, w, h, 26, ['#fbe9df', '#f8ddd1'], [9, 20], random);
    speckle(c, w, h, 14, ['#7d9b3f', '#94ad50'], [6, 12], random);
    c.strokeStyle = '#c9705f';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2 - 5, 0, 7);
    c.stroke();
});

export const salami = () => canvasTexture(256, 256, (c, w, h) => {
    const random = seeded(21);
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#b8321b'); g.addColorStop(0.72, '#a42414'); g.addColorStop(0.9, '#6f150c'); g.addColorStop(1, '#3a0c07');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.filter = 'blur(1px)';
    c.globalAlpha = 0.75;
    speckle(c, w, h, 95, ['#eba67c', '#f2c4a0', '#dc7a4e'], [3, 9], random);
    speckle(c, w, h, 60, ['#7a160d', '#5d0f09'], [2, 6], random);
    c.globalAlpha = 0.6;
    c.filter = 'none';
    c.strokeStyle = '#2c0805';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2 - 6, 0, 7);
    c.stroke();
});

export const cherryHalf = () => canvasTexture(256, 256, (c, w, h) => {
    const m = w / 2;
    c.fillStyle = '#c5231a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e2573b';
    c.beginPath(); c.arc(m, m, m * 0.84, 0, 7); c.fill();
    c.filter = 'blur(2px)';
    for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(m, m);
        c.rotate((i * Math.PI * 2) / 3 + 0.3);
        c.fillStyle = '#b81d12';
        c.beginPath(); c.ellipse(m * 0.42, 0, m * 0.27, m * 0.36, 0, 0, 7); c.fill();
        c.fillStyle = '#f3c55f';
        for (let k = 0; k < 7; k++) {
            c.beginPath(); c.ellipse(m * (0.3 + (k % 3) * 0.12), m * (-0.22 + k * 0.075), 6, 3.6, k, 0, 7); c.fill();
        }
        c.restore();
    }
    c.fillStyle = '#ee9079';
    c.beginPath(); c.arc(m, m, m * 0.13, 0, 7); c.fill();
    c.filter = 'none';
});

export const courgette = () => canvasTexture(256, 256, (c, w, h) => {
    const random = seeded(31);
    const m = w / 2;
    c.fillStyle = '#2d5a1c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#cfd583';
    c.beginPath(); c.arc(m, m, m * 0.87, 0, 7); c.fill();
    c.filter = 'blur(6px)';
    c.fillStyle = '#eee6ac';
    c.beginPath(); c.arc(m, m, m * 0.62, 0, 7); c.fill();
    c.filter = 'none';
    c.fillStyle = 'rgba(176,160,84,.8)';
    for (let i = 0; i < 15; i++) {
        const a = (i / 15) * 6.28 + random() * 0.2;
        const r = m * random.range(0.3, 0.46);
        c.beginPath(); c.ellipse(m + Math.cos(a) * r, m + Math.sin(a) * r, 8, 4, a, 0, 7); c.fill();
    }
    c.filter = 'blur(4px)';
    c.strokeStyle = 'rgba(74,38,14,.78)';
    c.lineWidth = 17;
    for (const x of [0.24, 0.5, 0.76]) {
        c.beginPath(); c.moveTo(w * x, h * 0.08); c.lineTo(w * x, h * 0.92); c.stroke();
    }
    c.filter = 'none';
});

/** Painted in the same space as the extruded mushroom outline: x and y in [-0.5, 0.5]. */
export const mushroom = () => canvasTexture(256, 256, (c, w, h) => {
    const random = seeded(17);
    c.fillStyle = '#e4d0a9';
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.25;
    speckle(c, w, h, 300, ['#c79f64', '#fff2d4', '#a87840'], [3, 12], random);
    c.globalAlpha = 1;
    c.filter = 'blur(3px)';
    c.strokeStyle = '#6b4320';
    c.lineWidth = 20;
    c.beginPath(); c.arc(w / 2, h * 0.52, w * 0.44, Math.PI, 0); c.stroke();
    c.fillStyle = '#5b3a20';
    for (const side of [-1, 1]) {
        c.beginPath(); c.ellipse(w / 2 + side * w * 0.22, h * 0.52, w * 0.14, h * 0.05, side * 0.25, 0, 7); c.fill();
    }
    c.filter = 'none';
});
