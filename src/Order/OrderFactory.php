<?php

namespace App\Order;

use App\Http\InvalidInput;
use App\Http\JsonBody;
use App\Menu\MenuRepository;

/** Turns a basket sent by the browser into a priced order. Prices only ever come from the menu file. */
final class OrderFactory
{
    private const MAX_LINES = 30;
    private const MAX_QUANTITY = 20;

    public function __construct(private readonly MenuRepository $menu)
    {
    }

    public function create(array $input): array
    {
        $errors = [];
        $name = JsonBody::text($input, 'name', 60);
        if ('' === $name) {
            $errors['name'] = 'Tell us who the order is for.';
        }
        $service = $input['service'] ?? null;
        if (!\in_array($service, ['table', 'pickup'], true)) {
            $errors['service'] = 'Choose table or pickup.';
        }

        $lines = [];
        $total = 0;
        $items = $input['items'] ?? null;
        if (!\is_array($items) || [] === $items || \count($items) > self::MAX_LINES) {
            $errors['items'] = 'Your order is empty.';
        } else {
            foreach ($items as $line) {
                $priced = \is_array($line) ? $this->line($line) : null;
                if (null === $priced) {
                    $errors['items'] = 'One of the dishes is not on the menu any more.';
                    break;
                }
                $lines[] = $priced;
                $total += $priced['total'];
            }
        }
        if ($errors) {
            throw new InvalidInput($errors);
        }

        return [
            'reference' => 'P-'.strtoupper(bin2hex(random_bytes(3))),
            'name' => $name,
            'service' => $service,
            'note' => JsonBody::text($input, 'note', 240),
            'lines' => $lines,
            'total' => $total,
            'currency' => $this->menu->all()['currency'],
            'createdAt' => (new \DateTimeImmutable())->format(\DATE_ATOM),
        ];
    }

    private function line(array $line): ?array
    {
        $quantity = $line['quantity'] ?? null;
        $entry = \is_string($line['id'] ?? null) ? $this->menu->find($line['id']) : null;
        if (null === $entry || !\is_int($quantity) || $quantity < 1 || $quantity > self::MAX_QUANTITY) {
            return null;
        }

        $unit = $entry['item']['price'];
        $size = null;
        if ($entry['sized']) {
            $size = \is_string($line['size'] ?? null) ? $this->menu->size($line['size']) : null;
            if (null === $size) {
                return null;
            }
            $unit += $size['surcharge'];
        }

        return [
            'id' => $entry['item']['id'],
            'name' => $entry['item']['name'],
            'size' => $size['id'] ?? null,
            'quantity' => $quantity,
            'unit' => $unit,
            'total' => $unit * $quantity,
        ];
    }
}
