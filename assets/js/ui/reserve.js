import { post, showErrors } from '../core/api.js';

/** The booking form. The guest stepper also lays the 3D table. */
export function createReserve({ world }) {
    const section = document.querySelector('#reserve');
    const form = section.querySelector('form');
    const guests = form.elements.guests;
    const done = section.querySelector('.done');
    const submit = form.querySelector('[type="submit"]');

    const lay = () => {
        const count = Number(guests.value);
        form.querySelector('.guest-word').textContent = count === 1 ? 'guest' : 'guests';
        form.querySelectorAll('[data-guests]').forEach((button) => {
            const next = count + Number(button.dataset.guests);
            button.disabled = next < Number(guests.min) || next > Number(guests.max);
        });
        world?.places.set(count);
    };
    form.querySelectorAll('[data-guests]').forEach((button) => button.addEventListener('click', () => {
        guests.value = Number(guests.value) + Number(button.dataset.guests);
        lay();
    }));
    guests.addEventListener('change', () => {
        guests.value = Math.max(Number(guests.min), Math.min(Number(guests.max), Math.round(Number(guests.value)) || 2));
        lay();
    });
    lay();

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        submit.disabled = true;
        const data = new FormData(form);
        const result = await post(form.action, {
            name: data.get('name'), date: data.get('date'), time: data.get('time'), guests: Number(data.get('guests')),
        });
        submit.disabled = false;
        showErrors(form, result.errors);
        if (!result.ok) return;
        const { name, date, time, reference } = result.data;
        const day = new Date(`${date}T12:00`).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
        done.querySelector('.reference').textContent = reference;
        done.querySelector('.summary').textContent = `${name}, a table for ${result.data.guests} on ${day} at ${time}.`;
        form.hidden = true;
        done.hidden = false;
        done.focus();
    });
    done.querySelector('button').addEventListener('click', () => {
        done.hidden = true;
        form.hidden = false;
        form.elements.date.focus();
    });
}
