<?php

namespace App\Reservation;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** Tuesday to Sunday, lunch and dinner. */
final class OpeningHours
{
    public const MAX_DAYS_AHEAD = 90;
    private const CLOSED_WEEKDAY = 1;

    private readonly \DateTimeZone $timezone;

    public function __construct(#[Autowire('%app.timezone%')] string $timezone)
    {
        $this->timezone = new \DateTimeZone($timezone);
    }

    /** @return list<string> */
    public function slots(): array
    {
        return ['13:00', '13:30', '14:00', '14:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30'];
    }

    public function now(): \DateTimeImmutable
    {
        return new \DateTimeImmutable('now', $this->timezone);
    }

    /** Returns a message when the table cannot be booked, null when it can. */
    public function problem(string $date, string $time): ?string
    {
        $moment = \DateTimeImmutable::createFromFormat('!Y-m-d H:i', $date.' '.$time, $this->timezone);
        if (false === $moment || $moment->format('Y-m-d H:i') !== $date.' '.$time) {
            return 'Choose a valid day and time.';
        }
        if (!\in_array($time, $this->slots(), true)) {
            return 'The kitchen is closed at that time.';
        }
        if (self::CLOSED_WEEKDAY === (int) $moment->format('N')) {
            return 'We are closed on Mondays. Pick another day.';
        }
        if ($moment <= $this->now()) {
            return 'That time has already passed.';
        }
        if ($moment > $this->now()->modify('+'.self::MAX_DAYS_AHEAD.' days')) {
            return 'We take bookings up to '.self::MAX_DAYS_AHEAD.' days ahead.';
        }

        return null;
    }
}
