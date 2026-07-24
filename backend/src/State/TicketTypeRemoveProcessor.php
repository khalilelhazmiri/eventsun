<?php

namespace App\State;

use ApiPlatform\Metadata\Operation;
use ApiPlatform\State\ProcessorInterface;
use App\Entity\TicketType;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * @implements ProcessorInterface<TicketType, null>
 */
final readonly class TicketTypeRemoveProcessor implements ProcessorInterface
{
    public function __construct(
        #[Autowire(service: 'api_platform.doctrine.orm.state.remove_processor')]
        private ProcessorInterface $removeProcessor,
    ) {
    }

    public function process(mixed $data, Operation $operation, array $uriVariables = [], array $context = []): mixed
    {
        \assert($data instanceof TicketType);

        if ($data->getSold() > 0) {
            throw new ConflictHttpException('Tickets of this type were already sold; lower its capacity instead.');
        }

        return $this->removeProcessor->process($data, $operation, $uriVariables, $context);
    }
}
