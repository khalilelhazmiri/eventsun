<?php

namespace App\Controller;

use App\Entity\Event;
use App\Entity\Ticket;
use App\Entity\User;
use App\Repository\EventRepository;
use App\Repository\TicketRepository;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[IsGranted('ROLE_ORGANIZER')]
#[Route('/api/organizer')]
final class OrganizerController extends ApiController
{
    public function __construct(
        private readonly EventRepository $events,
        private readonly TicketRepository $tickets,
    ) {
    }

    #[Route('/events', name: 'organizer_events', methods: ['GET'])]
    public function events(#[CurrentUser] User $user): JsonResponse
    {
        $rows = array_map(fn (Event $e) => [
            'id' => $e->getId(),
            'title' => $e->getTitle(),
            'slug' => $e->getSlug(),
            'location' => $e->getLocation(),
            'startDate' => $e->getStartDate()?->format(\DATE_ATOM),
            'endDate' => $e->getEndDate()?->format(\DATE_ATOM),
            'past' => $e->isPast(),
            'capacity' => array_sum($e->getTicketTypes()->map(fn ($t) => $t->getQuantity())->toArray()),
        ] + $this->tickets->statsForEvent($e), $this->events->findBy(['organizer' => $user], ['startDate' => 'ASC']));

        return $this->json([
            'events' => $rows,
            'totals' => [
                'events' => \count($rows),
                'sold' => array_sum(array_column($rows, 'sold')),
                'checkedIn' => array_sum(array_column($rows, 'checkedIn')),
                'revenueCents' => array_sum(array_column($rows, 'revenueCents')),
            ],
        ]);
    }

    #[Route('/events/{id}/attendees', name: 'organizer_attendees', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function attendees(int $id, #[CurrentUser] User $user): JsonResponse
    {
        $event = $this->ownedEvent($id, $user);
        if (!$event) {
            return $this->error('Event not found.', Response::HTTP_NOT_FOUND);
        }

        return $this->json([
            'stats' => $this->tickets->statsForEvent($event),
            'attendees' => array_map(fn (Ticket $t) => $t->toArray(), $this->tickets->findForEvent($event)),
        ]);
    }

    /**
     * Validates a scanned QR code. Returns 200 the first time, 409 if the
     * ticket was already used, 404/422 if it doesn't belong to this event.
     */
    #[Route('/events/{id}/check-in', name: 'organizer_check_in', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function checkIn(int $id, Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $event = $this->ownedEvent($id, $user);
        if (!$event) {
            return $this->error('Event not found.', Response::HTTP_NOT_FOUND);
        }

        $code = strtolower(trim((string) ($this->payload($request)['code'] ?? '')));
        $ticket = preg_match('/^[a-f0-9]{32}$/', $code) ? $this->tickets->findOneBy(['code' => $code]) : null;
        if (!$ticket) {
            return $this->error('Unknown ticket.', Response::HTTP_NOT_FOUND, ['result' => 'invalid']);
        }
        if ($ticket->getEvent()->getId() !== $event->getId()) {
            return $this->error('This ticket is for another event.', Response::HTTP_UNPROCESSABLE_ENTITY, ['result' => 'wrong_event', 'ticket' => $ticket->toArray()]);
        }

        if (!$this->tickets->checkIn($ticket)) {
            return $this->error('Ticket already used.', Response::HTTP_CONFLICT, ['result' => 'already_checked_in', 'ticket' => $ticket->toArray()]);
        }

        return $this->json(['result' => 'checked_in', 'message' => 'Welcome in!', 'ticket' => $ticket->toArray()]);
    }

    private function ownedEvent(int $id, User $user): ?Event
    {
        $event = $this->events->find($id);

        return $event && $event->getOrganizer() === $user ? $event : null;
    }
}
