<?php

namespace App\Menu;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Read-only access to data/menu.json, the single source for the page, the API and the 3D table. */
final class MenuRepository
{
    private ?array $menu = null;

    public function __construct(
        #[Autowire('%kernel.project_dir%/data/menu.json')]
        private readonly string $file,
    ) {
    }

    public function all(): array
    {
        return $this->menu ??= json_decode((string) file_get_contents($this->file), true, 32, \JSON_THROW_ON_ERROR);
    }

    /** The pizzas that are modelled in 3D, in wheel order. */
    public function wheel(): array
    {
        $pizzas = [];
        foreach ($this->all()['sections'] as $section) {
            foreach ($section['items'] as $item) {
                if ($item['wheel'] ?? false) {
                    $pizzas[] = $item;
                }
            }
        }

        return $pizzas;
    }

    /** @return array{item: array, sized: bool}|null */
    public function find(string $id): ?array
    {
        foreach ($this->all()['sections'] as $section) {
            foreach ($section['items'] as $item) {
                if ($item['id'] === $id) {
                    return ['item' => $item, 'sized' => $section['sized']];
                }
            }
        }

        return null;
    }

    public function size(string $id): ?array
    {
        foreach ($this->all()['sizes'] as $size) {
            if ($size['id'] === $id) {
                return $size;
            }
        }

        return null;
    }
}
