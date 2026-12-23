<?php

namespace App\Reservation;

use App\Http\InvalidInput;
use App\Http\JsonBody;

final class ReservationFactory
{
    public const MIN_GUESTS = 1;
    public const MAX_GUESTS = 10;

    public function __construct(private readonly OpeningHours $hours)
    {
    }

    public function create(array $input): array
    {
        $errors = [];
        $name = JsonBody::text($input, 'name', 60);
        if ('' === $name) {
            $errors['name'] = 'Add a name for the table.';
        }
        $guests = $input['guests'] ?? null;
        if (!\is_int($guests) || $guests < self::MIN_GUESTS || $guests > self::MAX_GUESTS) {
            $errors['guests'] = \sprintf('Tables seat %d to %d people.', self::MIN_GUESTS, self::MAX_GUESTS);
        }
        $date = JsonBody::text($input, 'date', 10);
        $time = JsonBody::text($input, 'time', 5);
        if (null !== $problem = $this->hours->problem($date, $time)) {
            $errors['date'] = $problem;
        }
        if ($errors) {
            throw new InvalidInput($errors);
        }

        return [
            'reference' => 'T-'.strtoupper(bin2hex(random_bytes(3))),
            'name' => $name,
            'guests' => $guests,
            'date' => $date,
            'time' => $time,
            'createdAt' => $this->hours->now()->format(\DATE_ATOM),
        ];
    }
}
