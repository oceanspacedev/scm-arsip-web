<?php

namespace App\Providers;

use App\Models\User;
use App\Services\ScmSettings;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::define('admin', fn (User $user) => $user->isApproved() && $user->isAdmin());
        foreach (array_keys(ScmSettings::getDefaultPermissions()['Admin SCM']) as $ability) {
            Gate::define($ability, function (User $user) use ($ability) {
                $role = $user->permissionRole();
                if (!$user->isApproved() || !$role) {
                    return false;
                }

                return $user->isAdmin() || (app(ScmSettings::class)->permissions()[$role][$ability] ?? false) === true;
            });
        }
    }
}
