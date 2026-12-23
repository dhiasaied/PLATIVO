import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import Lenis from 'lenis';
import { reducedMotion } from './js/core/quality.js';
import { useCurrency } from './js/core/format.js';
import { OrderStore } from './js/core/OrderStore.js';
import { World } from './js/scene/World.js';
import { createCarousel } from './js/ui/carousel.js';
import { createJourney } from './js/ui/journey.js';
import { createDetail } from './js/ui/detail.js';
import { createOrder } from './js/ui/order.js';
import { createMenu } from './js/ui/menu.js';
import { createReserve } from './js/ui/reserve.js';
import { toast } from './js/ui/toast.js';

gsap.registerPlugin(ScrollTrigger);

const menu = JSON.parse(document.querySelector('#menu-data').textContent);
const wheel = menu.sections.flatMap((section) => section.items).filter((item) => item.wheel);
const loader = document.querySelector('.loader');
const root = document.documentElement;

async function createWorld() {
    try {
        const world = new World(document.querySelector('.webgl'), {
            ids: wheel.map((item) => item.id),
            lettering: 'PLATIVO · WOOD FIRED · TWO DAY DOUGH · ',
            maxGuests: Number(document.querySelector('#reserve [name="guests"]').max),
        });
        await Promise.all([document.fonts.load('600 40px "JetBrains Mono"'), document.fonts.ready]);
        await world.build((progress) => gsap.set(loader.querySelector('i'), { scaleX: progress }));
        return world;
    } catch (error) {
        console.error(error);
        root.classList.add('no-webgl');
        return null;
    }
}

async function start() {
    useCurrency(menu.currency, menu.symbol);
    const world = await createWorld();
    const thumbnails = world?.thumbnails() ?? {};

    const lenis = new Lenis({ autoRaf: false, lerp: 0.11, smoothWheel: !reducedMotion.matches, anchors: { offset: 0 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add((time, milliseconds) => {
        lenis.raf(time * 1000);
        world?.render(milliseconds / 1000);
    });

    const order = new OrderStore(menu);
    const detail = createDetail({ menu, order, world, lenis, thumbnails, toast });
    const carousel = createCarousel({ world, lenis, onOpen: (index) => detail.open(wheel[index].id, { onStage: true }) });
    createJourney(world);
    createOrder({ order, lenis });
    createMenu({ thumbnails, onOpen: (id) => detail.open(id) });
    createReserve({ world });

    document.querySelectorAll('.dish [data-open]').forEach((button) => {
        button.addEventListener('click', () => detail.open(button.dataset.open, { onStage: true }));
    });

    if (world) {
        window.addEventListener('pointermove', (event) => {
            if (event.pointerType === 'mouse') world.setPointer((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
        }, { passive: true });
        let width = innerWidth;
        window.addEventListener('resize', () => {
            // Mobile browsers fire resize when the address bar hides; the canvas is sized in lvh, so ignore those.
            if (innerWidth === width && matchMedia('(pointer: coarse)').matches) return;
            width = innerWidth;
            world.resize();
        });
        world.renderer.domElement.addEventListener('webglcontextlost', () => root.classList.add('no-webgl'));
    }
    if (menu.debug) window.__plativo = { world, lenis, carousel };

    ScrollTrigger.refresh();
    root.classList.add('is-ready');
    const atTop = window.scrollY < 40;
    if (world && atTop) world.playIntro();
    else if (world) world.steam.uniforms.uAmount.value = 0.22;
    gsap.delayedCall(atTop && world && !reducedMotion.matches ? 1.55 : 0, carousel.start);
}

start();
