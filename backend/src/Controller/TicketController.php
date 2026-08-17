<?php

namespace App\Controller;

use App\Entity\Ticket;
use App\Entity\TicketType;
use App\Entity\User;
use App\Repository\TicketRepository;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

final class TicketController extends ApiController
{
    public const MAX_PER_ORDER = 10;

    /**
     * Reserves tickets. The ticket type row is locked for the duration of the
     * transaction so two buyers can never oversell the last seats.
     */
    #[Route('/api/ticket_types/{id}/book', name: 'ticket_book', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function book(int $id, Request $request, #[CurrentUser] User $user, EntityManagerInterface $em): JsonResponse
    {
        $quantity = $this->payload($request)['quantity'] ?? 1;
        if (!\is_int($quantity) || $quantity < 1 || $quantity > self::MAX_PER_ORDER) {
            return $this->error(sprintf('Quantity must be between 1 and %d.', self::MAX_PER_ORDER), Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $em->wrapInTransaction(function () use ($em, $id, $quantity, $user): JsonResponse {
            $type = $em->find(TicketType::class, $id, LockMode::PESSIMISTIC_WRITE);
            if (!$type) {
                return $this->error('Ticket type not found.', Response::HTTP_NOT_FOUND);
            }
            if ($type->getEvent()->isPast()) {
                return $this->error('This event has already ended.', Response::HTTP_CONFLICT);
            }
            if ($type->getRemaining() < $quantity) {
                return $this->error(
                    0 === $type->getRemaining() ? 'Sold out.' : sprintf('Only %d tickets left.', $type->getRemaining()),
                    Response::HTTP_CONFLICT,
                    ['remaining' => $type->getRemaining()],
                );
            }

            $type->recordSale($quantity);
            $tickets = [];
            for ($i = 0; $i < $quantity; ++$i) {
                $em->persist($tickets[] = new Ticket($type, $user));
            }
            $em->flush();

            return $this->json(['tickets' => array_map(fn (Ticket $t) => $t->toArray(), $tickets)], Response::HTTP_CREATED);
        });
    }

    #[Route('/api/me/tickets', name: 'my_tickets', methods: ['GET'])]
    public function mine(#[CurrentUser] User $user, TicketRepository $tickets): JsonResponse
    {
        return $this->json(array_map(fn (Ticket $t) => $t->toArray(), $tickets->findForOwner($user)));
    }

    #[Route('/api/tickets/{code}', name: 'ticket_show', requirements: ['code' => '[a-f0-9]{32}'], methods: ['GET'])]
    public function show(string $code, #[CurrentUser] User $user, TicketRepository $tickets): JsonResponse
    {
        $ticket = $tickets->findOneBy(['code' => $code]);
        if (!$ticket || ($ticket->getOwner() !== $user && $ticket->getEvent()->getOrganizer() !== $user)) {
            return $this->error('Ticket not found.', Response::HTTP_NOT_FOUND);
        }

        return $this->json($ticket->toArray());
    }
}
