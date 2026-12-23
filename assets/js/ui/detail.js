import { createDrawer } from './dialog.js';
import { money } from '../core/format.js';

/** The dish sheet: ingredients that lift off the 3D pizza, allergens, size and "add to order". */
export function createDetail({ menu, order, world, lenis, thumbnails, toast }) {
    const dialog = document.querySelector('#dish-sheet');
    const $ = (selector) => dialog.querySelector(selector);
    const sizes = [...dialog.querySelectorAll('input[name="size"]')];
    const add = $('.add');
    let dish = null;
    let live = false;

    const drawer = createDrawer(dialog, lenis, {
        onClose: () => { if (live) world.closeDish(); live = false; },
    });

    const size = () => (dish.sized ? sizes.find((input) => input.checked).value : null);

    function price() {
        add.querySelector('b').textContent = money(order.unit(dish.id, size()));
    }

    function chips(container, labels, make) {
        container.replaceChildren(...labels.map(make));
    }

    function open(id, { onStage = false } = {}) {
        dish = order.items.get(id);
        live = onStage && Boolean(world);
        dialog.classList.toggle('on-stage', live);
        $('h2').textContent = dish.name;
        $('.about').textContent = dish.description;
        const image = $('.portrait');
        image.hidden = live || !thumbnails[id];
        if (thumbnails[id]) image.src = thumbnails[id];

        const ingredients = dish.ingredients ?? [];
        $('.ingredients').hidden = ingredients.length === 0;
        $('.lift-hint').hidden = !live;
        chips($('.ingredients .chips'), ingredients, ({ label, layer }) => {
            const interactive = live && layer && layer !== 'base';
            const chip = document.createElement(interactive ? 'button' : 'span');
            chip.className = 'chip';
            chip.textContent = label;
            if (interactive) {
                chip.type = 'button';
                chip.setAttribute('aria-pressed', 'false');
                chip.addEventListener('click', () => {
                    const on = chip.getAttribute('aria-pressed') !== 'true';
                    dialog.querySelectorAll('[aria-pressed]').forEach((c) => c.setAttribute('aria-pressed', 'false'));
                    chip.setAttribute('aria-pressed', String(on));
                    world.liftIngredient(on ? layer : null);
                });
            }
            return chip;
        });
        const allergens = dish.allergens.length ? dish.allergens.map((a) => menu.allergens[a]) : ['None of the listed allergens'];
        chips($('.allergens .chips'), allergens, (label) => Object.assign(document.createElement('span'), { className: 'chip', textContent: label }));
        $('.sizes').hidden = !dish.sized;
        sizes[0].checked = true;
        price();
        if (live) world.openDish();
        drawer.open();
        drawer.panel.scrollTop = 0;
    }

    sizes.forEach((input) => input.addEventListener('change', () => {
        price();
        if (live) world.setPortion(Number(input.dataset.diameter) / Number(sizes[0].dataset.diameter));
    }));

    add.addEventListener('click', () => {
        const chosen = size();
        order.add(dish.id, chosen);
        const label = chosen ? `${dish.name}, ${order.sizes.get(chosen).label.toLowerCase()},` : dish.name;
        const celebrate = live;
        drawer.close();
        if (celebrate) world.celebrate();
        toast(`${label} added to your order`);
    });

    // Outside the panel, dragging turns the pizza and a plain click closes the sheet.
    let grab = null;
    dialog.addEventListener('pointerdown', (event) => {
        if (event.target === dialog) grab = { x: event.clientX, moved: 0 };
    });
    dialog.addEventListener('pointermove', (event) => {
        if (!grab) return;
        const dx = event.clientX - grab.x;
        grab.x = event.clientX;
        grab.moved += Math.abs(dx);
        if (live) world.turnDish(dx * 0.008);
    });
    dialog.addEventListener('pointerup', () => {
        if (grab && grab.moved < 6) drawer.close();
        grab = null;
    });
    dialog.addEventListener('pointercancel', () => { grab = null; });

    return { open, close: drawer.close };
}
