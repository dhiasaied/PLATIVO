import gsap from 'gsap';
import { createDrawer } from './dialog.js';
import { money } from '../core/format.js';
import { post, showErrors } from '../core/api.js';

/** The order drawer: quantities, name, table or pickup, and the confirmation. */
export function createOrder({ order, lenis }) {
    const dialog = document.querySelector('#order-sheet');
    const drawer = createDrawer(dialog, lenis);
    const list = dialog.querySelector('.lines');
    const form = dialog.querySelector('form');
    const empty = dialog.querySelector('.empty');
    const done = dialog.querySelector('.done');
    const submit = form.querySelector('[type="submit"]');
    const template = dialog.querySelector('template');
    const badges = document.querySelectorAll('[data-order-count]');

    function render() {
        badges.forEach((badge) => { badge.textContent = order.count; });
        list.replaceChildren(...order.lines.map((line, i) => {
            const row = template.content.firstElementChild.cloneNode(true);
            const { name } = order.items.get(line.id);
            row.querySelector('.name').textContent = name;
            row.querySelector('.size').textContent = line.size ? order.sizes.get(line.size).label : '';
            row.querySelector('.quantity').textContent = line.quantity;
            row.querySelector('.sum').textContent = money(order.unit(line.id, line.size) * line.quantity);
            const [less, more] = row.querySelectorAll('button');
            less.setAttribute('aria-label', `One less ${name}`);
            more.setAttribute('aria-label', `One more ${name}`);
            less.addEventListener('click', () => step(i, -1, 0));
            more.addEventListener('click', () => step(i, 1, 1));
            return row;
        }));
        const has = order.count > 0;
        list.hidden = form.hidden = !has;
        empty.hidden = has || !done.hidden;
        submit.querySelector('b').textContent = money(order.total);
    }

    function step(index, by, button) {
        order.change(index, by);
        // Rows are rebuilt, so hand keyboard focus back to the same control.
        (list.children[index]?.querySelectorAll('button')[button] ?? dialog.querySelector('[data-close]')).focus();
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        submit.disabled = true;
        const data = new FormData(form);
        const result = await post(form.action, {
            name: data.get('name'), service: data.get('service'), note: data.get('note'),
            items: order.lines.map(({ id, size, quantity }) => ({ id, size, quantity })),
        });
        submit.disabled = false;
        showErrors(form, result.errors);
        if (!result.ok) return;
        done.querySelector('.reference').textContent = result.data.reference;
        done.querySelector('.summary').textContent = `${result.data.name}, that is ${money(result.data.total)}. ${result.data.service === 'table' ? 'We will bring it to your table.' : 'Pick it up at the counter.'}`;
        done.hidden = false;
        form.reset();
        order.clear();
        done.focus();
    });

    order.addEventListener('change', () => {
        render();
        gsap.fromTo(badges, { scale: 1.5 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    });
    document.querySelectorAll('[data-open-order]').forEach((button) => button.addEventListener('click', () => {
        done.hidden = true;
        render();
        drawer.open();
    }));
    render();
}
