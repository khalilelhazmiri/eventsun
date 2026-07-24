<?php

namespace App\Entity;

use ApiPlatform\Metadata\ApiResource;
use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Get;
use ApiPlatform\Metadata\Patch;
use ApiPlatform\Metadata\Post;
use App\Repository\TicketTypeRepository;
use App\State\TicketTypeRemoveProcessor;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Serializer\Attribute\Groups;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

#[ORM\Entity(repositoryClass: TicketTypeRepository::class)]
#[ApiResource(
    operations: [
        new Get(),
        new Post(
            denormalizationContext: ['groups' => ['ticket_type:write', 'ticket_type:create']],
            securityPostDenormalize: "is_granted('ROLE_ORGANIZER') and object.getEvent() and object.getEvent().getOrganizer() == user",
        ),
        new Patch(security: "is_granted('ROLE_ORGANIZER') and object.getEvent().getOrganizer() == user"),
        new Delete(
            security: "is_granted('ROLE_ORGANIZER') and object.getEvent().getOrganizer() == user",
            processor: TicketTypeRemoveProcessor::class,
        ),
    ],
    normalizationContext: ['groups' => ['ticket_type:read']],
    denormalizationContext: ['groups' => ['ticket_type:write']],
)]
class TicketType
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    #[Groups(['ticket_type:read', 'event:read'])]
    private ?int $id = null;

    #[ORM\Column(length: 255)]
    #[Groups(['ticket_type:read', 'ticket_type:write', 'event:read'])]
    #[Assert\NotBlank]
    #[Assert\Length(max: 255)]
    private ?string $name = null;

    /** Price in cents; 0 means a free ticket. */
    #[ORM\Column]
    #[Groups(['ticket_type:read', 'ticket_type:write', 'event:read'])]
    #[Assert\NotNull]
    #[Assert\PositiveOrZero]
    private ?int $priceCents = null;

    /** Total capacity for this ticket type. */
    #[ORM\Column]
    #[Groups(['ticket_type:read', 'ticket_type:write', 'event:read'])]
    #[Assert\NotNull]
    #[Assert\Positive]
    private ?int $quantity = null;

    #[ORM\Column(options: ['default' => 0])]
    #[Groups(['ticket_type:read', 'event:read'])]
    private int $sold = 0;

    #[ORM\ManyToOne(inversedBy: 'ticketTypes')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    #[Groups(['ticket_type:read', 'ticket_type:create'])]
    #[Assert\NotNull]
    private ?Event $event = null;

    #[Assert\Callback]
    public function validateCapacity(ExecutionContextInterface $context): void
    {
        if (null !== $this->quantity && $this->quantity < $this->sold) {
            $context->buildViolation(sprintf('Capacity cannot be lower than the %d tickets already sold.', $this->sold))
                ->atPath('quantity')
                ->addViolation();
        }
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): ?string
    {
        return $this->name;
    }

    public function setName(string $name): static
    {
        $this->name = $name;

        return $this;
    }

    public function getPriceCents(): ?int
    {
        return $this->priceCents;
    }

    public function setPriceCents(int $priceCents): static
    {
        $this->priceCents = $priceCents;

        return $this;
    }

    public function getQuantity(): ?int
    {
        return $this->quantity;
    }

    public function setQuantity(int $quantity): static
    {
        $this->quantity = $quantity;

        return $this;
    }

    public function getSold(): int
    {
        return $this->sold;
    }

    #[Groups(['ticket_type:read', 'event:read'])]
    public function getRemaining(): int
    {
        return max(0, (int) $this->quantity - $this->sold);
    }

    public function recordSale(int $count): static
    {
        if ($count > $this->getRemaining()) {
            throw new \LogicException('Not enough tickets left.');
        }
        $this->sold += $count;

        return $this;
    }

    public function getEvent(): ?Event
    {
        return $this->event;
    }

    public function setEvent(?Event $event): static
    {
        $this->event = $event;

        return $this;
    }
}
