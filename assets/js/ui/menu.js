/** The written menu: thumbnails rendered from the 3D pizzas, dietary filters and dish links. */
export function createMenu({ thumbnails, onOpen }) {
    const section = document.querySelector('#menu');
    const rows = [...section.querySelectorAll('[data-dish]')];
    const filters = [...section.querySelectorAll('.filters input')];
    const status = section.querySelector('.filter-status');

    rows.forEach((row) => {
        const image = row.querySelector('img');
        if (image && thumbnails[row.dataset.dish]) {
            image.src = thumbnails[row.dataset.dish];
            image.hidden = false;
        }
        row.querySelector('button').addEventListener('click', () => onOpen(row.dataset.dish));
    });

    filters.forEach((filter) => filter.addEventListener('change', () => {
        const active = filters.filter((f) => f.checked).map((f) => f.value);
        let left = 0;
        rows.forEach((row) => {
            const allergens = row.dataset.allergens.split(' ');
            const fits = active.every((rule) => (rule === 'vegetarian' ? row.dataset.vegetarian === '1' : !allergens.includes(rule)));
            row.classList.toggle('is-out', !fits);
            left += fits ? 1 : 0;
        });
        status.textContent = active.length ? `${left} of ${rows.length} dishes fit` : '';
    }));
}
