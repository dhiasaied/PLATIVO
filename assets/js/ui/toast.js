const element = document.querySelector('.toast');
let timer;

export function toast(message) {
    element.textContent = message;
    element.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(() => element.classList.remove('is-visible'), 3200);
}
