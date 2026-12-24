<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;

abstract class ScmApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();

        // Pisahkan JSON konfigurasi dan unggahan lokal dari berkas milik pengguna.
        $root = storage_path('framework/testing/scm-'.bin2hex(random_bytes(8)));
        File::ensureDirectoryExists($root.'/app');
        File::ensureDirectoryExists($root.'/public');
        $this->app->useStoragePath($root);
        $this->app->usePublicPath($root.'/public');
        config(['filesystems.disks.arsip_documents.root' => $root.'/app/private/documents']);
        $this->beforeApplicationDestroyed(fn () => File::deleteDirectory($root));

        $this->signInAs('Admin SCM', 'Reza');
    }

    protected function signInAs(string $role, string $name = 'Penguji', string $status = 'approved'): User
    {
        $user = User::factory()->create(compact('name', 'role', 'status'));
        $this->actingAs($user);

        return $user;
    }
}
