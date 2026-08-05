<?php

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Validator\ConstraintViolationListInterface;

/**
 * Small helpers shared by the hand-written JSON endpoints.
 */
abstract class ApiController extends AbstractController
{
    /**
     * @return array<string, mixed>
     */
    protected function payload(Request $request): array
    {
        try {
            $data = json_decode($request->getContent(), true, 32, \JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            return [];
        }

        return \is_array($data) ? $data : [];
    }

    protected function error(string $message, int $status = Response::HTTP_BAD_REQUEST, array $extra = []): JsonResponse
    {
        return $this->json(['message' => $message] + $extra, $status);
    }

    protected function violations(ConstraintViolationListInterface $violations): JsonResponse
    {
        $errors = [];
        foreach ($violations as $violation) {
            $errors[$violation->getPropertyPath()] = (string) $violation->getMessage();
        }

        return $this->error('Validation failed.', Response::HTTP_UNPROCESSABLE_ENTITY, ['errors' => $errors]);
    }
}
