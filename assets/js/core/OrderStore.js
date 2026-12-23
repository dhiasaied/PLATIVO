const KEY = 'plativo.order';

/** The order being built, kept in localStorage so a reload does not lose it. */
export class OrderStore extends EventTarget {
    constructor(menu) {
        super();
        this.items = new Map(menu.sections.flatMap((s) => s.items.map((item) => [item.id, { ...item, sized: s.sized }])));
        this.sizes = new Map(menu.sizes.map((size) => [size.id, size]));
        this.lines = this.read();
    }

    read() {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY)) ?? [];
            return saved.filter((l) => this.items.has(l.id) && Number.isInteger(l.quantity) && l.quantity > 0 && (l.size === null || this.sizes.has(l.size)));
        } catch {
            return [];
        }
    }

    unit(id, size) {
        return this.items.get(id).price + (this.sizes.get(size)?.surcharge ?? 0);
    }

    get count() {
        return this.lines.reduce((sum, line) => sum + line.quantity, 0);
    }

    get total() {
        return this.lines.reduce((sum, line) => sum + line.quantity * this.unit(line.id, line.size), 0);
    }

    add(id, size, quantity = 1) {
        const line = this.lines.find((l) => l.id === id && l.size === size);
        if (line) line.quantity = Math.min(20, line.quantity + quantity);
        else this.lines.push({ id, size, quantity });
        this.save();
    }

    change(index, by) {
        const line = this.lines[index];
        line.quantity = Math.min(20, line.quantity + by);
        if (line.quantity < 1) this.lines.splice(index, 1);
        this.save();
    }

    clear() {
        this.lines = [];
        this.save();
    }

    save() {
        try {
            localStorage.setItem(KEY, JSON.stringify(this.lines));
        } catch { /* private mode: the order simply lives until the tab closes */ }
        this.dispatchEvent(new Event('change'));
    }
}
