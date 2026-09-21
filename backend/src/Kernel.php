<?php

namespace App;

use Symfony\Bundle\FrameworkBundle\Kernel\MicroKernelTrait;
use Symfony\Component\HttpKernel\Kernel as BaseKernel;

class Kernel extends BaseKernel
{
    use MicroKernelTrait;

    public function boot(): void
    {
        // DATETIME columns carry no zone: store and read everything as UTC so
        // results don't depend on the host's php.ini. The SPA localizes.
        date_default_timezone_set('UTC');

        parent::boot();
    }
}
