/** Posts JSON and always resolves to { ok, data, errors }. */
export async function post(url, body) {
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(body),
        });
        const data = await response.json();
        if (response.ok) return { ok: true, data, errors: {} };
        return { ok: false, errors: data.errors ?? { request: 'Something went wrong. Please try again.' } };
    } catch {
        return { ok: false, errors: { request: 'We could not reach the kitchen. Check your connection and try again.' } };
    }
}

/** Writes errors next to their fields and moves focus to the first one. */
export function showErrors(form, errors) {
    let first = null;
    form.querySelectorAll('[data-error]').forEach((slot) => {
        const message = errors[slot.dataset.error] ?? '';
        slot.textContent = message;
        const field = form.elements[slot.dataset.error];
        if (field instanceof HTMLElement) {
            field.toggleAttribute('aria-invalid', Boolean(message));
            if (message) first ??= field;
        }
    });
    first?.focus();
}
