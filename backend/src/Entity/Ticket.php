<?php

namespace App\Entity;

use App\Repository\TicketRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: TicketRepository::class)]
#[ORM\UniqueConstraint(name: 'UNIQ_TICKET_CODE', fields: ['code'])]
class Ticket
{
    public const STATUS_VALID = 'valid';
    public const STATUS_CHECKED_IN = 'checked_in';

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    /** Opaque random code encoded in the QR. */
    #[ORM\Column(length: 64)]
    private string $code;

    #[ORM\Column(length: 20)]
    private string $status = self::STATUS_VALID;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private TicketType $ticketType;

    #[ORM\ManyToOne(inversedBy: 'tickets')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    #[ORM\Column]
    private \DateTimeImmutable $purchasedAt;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $checkedInAt = null;

    public function __construct(TicketType $ticketType, User $owner)
    {
        $this->ticketType = $ticketType;
        $this->owner = $owner;
        $this->code = bin2hex(random_bytes(16));
        $this->purchasedAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCode(): string
    {
        return $this->code;
    }

    public function getStatus(): string
    {
        return $this->status;
    }

    public function getTicketType(): TicketType
    {
        return $this->ticketType;
    }

    public function getEvent(): Event
    {
        return $this->ticketType->getEvent();
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getPurchasedAt(): \DateTimeImmutable
    {
        return $this->purchasedAt;
    }

    public function getCheckedInAt(): ?\DateTimeImmutable
    {
        return $this->checkedInAt;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        $event = $this->getEvent();

        return [
            'id' => $this->id,
            'code' => $this->code,
            'status' => $this->status,
            'purchasedAt' => $this->purchasedAt->format(\DATE_ATOM),
            'checkedInAt' => $this->checkedInAt?->format(\DATE_ATOM),
            'holder' => ['name' => $this->owner->getFullName(), 'email' => $this->owner->getEmail()],
            'ticketType' => [
                'id' => $this->ticketType->getId(),
                'name' => $this->ticketType->getName(),
                'priceCents' => $this->ticketType->getPriceCents(),
            ],
            'event' => [
                'id' => $event->getId(),
                'title' => $event->getTitle(),
                'slug' => $event->getSlug(),
                'location' => $event->getLocation(),
                'startDate' => $event->getStartDate()?->format(\DATE_ATOM),
                'endDate' => $event->getEndDate()?->format(\DATE_ATOM),
            ],
        ];
    }
}
