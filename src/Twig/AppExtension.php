<?php

namespace App\Twig;

use App\Http\CspNonce;
use App\Menu\MenuRepository;
use Twig\Attribute\AsTwigFilter;
use Twig\Attribute\AsTwigFunction;

final class AppExtension
{
    private const SYMBOLS = ['EUR' => '€', 'USD' => '$', 'GBP' => '£', 'TND' => 'DT'];

    public function __construct(private readonly CspNonce $nonce, private readonly MenuRepository $menu)
    {
    }

    /** Cents to a two-decimal amount, without the symbol. */
    #[AsTwigFilter('amount')]
    public function amount(int $cents): string
    {
        return number_format($cents / 100, 2);
    }

    #[AsTwigFunction('currency_symbol')]
    public function currencySymbol(): string
    {
        $currency = $this->menu->all()['currency'];

        return self::SYMBOLS[$currency] ?? $currency;
    }

    #[AsTwigFunction('csp_nonce')]
    public function cspNonce(): string
    {
        return $this->nonce->get();
    }
}
