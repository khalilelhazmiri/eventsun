<?php

namespace App\Repository;

use App\Entity\Event;
use App\Entity\Ticket;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Ticket>
 */
class TicketRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Ticket::class);
    }

    /**
     * @return list<Ticket>
     */
    public function findForOwner(User $owner): array
    {
        return $this->createQueryBuilder('t')
            ->addSelect('tt', 'e')
            ->join('t.ticketType', 'tt')
            ->join('tt.event', 'e')
            ->where('t.owner = :owner')
            ->setParameter('owner', $owner)
            ->orderBy('e.startDate', 'ASC')
            ->addOrderBy('t.id', 'ASC')
            ->getQuery()
            ->getResult();
    }

    /**
     * @return list<Ticket>
     */
    public function findForEvent(Event $event): array
    {
        return $this->createQueryBuilder('t')
            ->addSelect('tt', 'o')
            ->join('t.ticketType', 'tt')
            ->join('t.owner', 'o')
            ->where('tt.event = :event')
            ->setParameter('event', $event)
            ->orderBy('t.purchasedAt', 'DESC')
            ->getQuery()
            ->getResult();
    }

    /**
     * Marks the ticket as checked in only if it is still valid. The single
     * conditional UPDATE makes double scans safe even when two devices scan
     * the same QR at the same moment.
     */
    public function checkIn(Ticket $ticket): bool
    {
        $affected = $this->getEntityManager()->createQuery(
            'UPDATE App\Entity\Ticket t SET t.status = :checked, t.checkedInAt = :now WHERE t.id = :id AND t.status = :valid'
        )
            ->setParameter('checked', Ticket::STATUS_CHECKED_IN)
            ->setParameter('valid', Ticket::STATUS_VALID)
            ->setParameter('now', new \DateTimeImmutable(), 'datetime_immutable')
            ->setParameter('id', $ticket->getId())
            ->execute();

        $this->getEntityManager()->refresh($ticket);

        return 1 === $affected;
    }

    /**
     * @return array{sold: int, checkedIn: int, revenueCents: int}
     */
    public function statsForEvent(Event $event): array
    {
        $row = $this->createQueryBuilder('t')
            ->select('COUNT(t.id) AS sold')
            ->addSelect('SUM(CASE WHEN t.status = :checked THEN 1 ELSE 0 END) AS checkedIn')
            ->addSelect('SUM(tt.priceCents) AS revenueCents')
            ->join('t.ticketType', 'tt')
            ->where('tt.event = :event')
            ->setParameter('event', $event)
            ->setParameter('checked', Ticket::STATUS_CHECKED_IN)
            ->getQuery()
            ->getSingleResult();

        return [
            'sold' => (int) $row['sold'],
            'checkedIn' => (int) $row['checkedIn'],
            'revenueCents' => (int) $row['revenueCents'],
        ];
    }
}
