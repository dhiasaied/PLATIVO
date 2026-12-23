<?php

namespace App\Controller;

use App\Menu\MenuRepository;
use App\Reservation\OpeningHours;
use App\Reservation\ReservationFactory;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class HomeController extends AbstractController
{
    #[Route('/', name: 'home', methods: ['GET'])]
    public function __invoke(MenuRepository $menu, OpeningHours $hours): Response
    {
        return $this->render('home/index.html.twig', [
            'menu' => $menu->all(),
            'wheel' => $menu->wheel(),
            'slots' => $hours->slots(),
            'today' => $hours->now()->format('Y-m-d'),
            'last_day' => $hours->now()->modify('+'.OpeningHours::MAX_DAYS_AHEAD.' days')->format('Y-m-d'),
            'max_guests' => ReservationFactory::MAX_GUESTS,
        ]);
    }
}
