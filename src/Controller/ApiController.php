<?php

namespace App\Controller;

use App\Http\JsonBody;
use App\Menu\MenuRepository;
use App\Order\OrderFactory;
use App\Reservation\ReservationFactory;
use App\Storage\JsonLineStore;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Attribute\AsController;
use Symfony\Component\Routing\Attribute\Route;

#[AsController]
#[Route('/api', name: 'api_', format: 'json')]
final class ApiController
{
    public function __construct(private readonly JsonLineStore $store)
    {
    }

    #[Route('/menu', name: 'menu', methods: ['GET'])]
    public function menu(MenuRepository $menu): JsonResponse
    {
        return new JsonResponse($menu->all());
    }

    #[Route('/orders', name: 'orders', methods: ['POST'])]
    public function order(Request $request, OrderFactory $orders): JsonResponse
    {
        $order = $orders->create(JsonBody::decode($request));
        $this->store->append('orders', $order);

        return new JsonResponse($order, 201);
    }

    #[Route('/reservations', name: 'reservations', methods: ['POST'])]
    public function reserve(Request $request, ReservationFactory $reservations): JsonResponse
    {
        $reservation = $reservations->create(JsonBody::decode($request));
        $this->store->append('reservations', $reservation);

        return new JsonResponse($reservation, 201);
    }
}
