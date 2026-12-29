<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ScmSettings;
use Illuminate\Http\Request;

class AdminSettingController extends Controller
{
    public function __construct(private ScmSettings $settings) {}

    public function myPermissions(Request $request)
    {
        $role = $request->user()->permissionRole();

        return response()->json([
            'success' => true,
            'permissions' => [$role => $this->settings->permissions()[$role]],
        ]);
    }

    /**
     * GET /api/settings
     * Public endpoint to get global settings
     */
    public function getPublicSettings()
    {
        $settings = $this->settings->getSettingsData();

        return response()->json([
            'success' => true,
            'settings' => [
                'tax_rate_standard' => (int) ($settings['tax_rate_standard'] ?? 11),
            ]
        ]);
    }

    /**
     * GET /api/admin/role-permissions
     * Ambil data matriks hak akses per role
     */
    public function getRolePermissions()
    {
        $defaults = ScmSettings::getDefaultPermissions();
        $permissions = $this->settings->permissions();

        return response()->json([
            'success' => true,
            'permissions' => $permissions,
            'defaults' => $defaults,
        ]);
    }

    /**
     * POST /api/admin/role-permissions
     * Simpan perubahan matriks hak akses role
     */
    public function updateRolePermissions(Request $request)
    {
        $request->validate(['permissions.*' => 'array', 'permissions.*.*' => 'boolean']);
        $permissions = $request->input('permissions', []);
        if (!is_array($permissions) || empty($permissions)) {
            return response()->json([
                'success' => false,
                'message' => 'Format data role permission tidak valid.'
            ], 422);
        }

        $settings = $this->settings->getSettingsData();
        $defaults = ScmSettings::getDefaultPermissions();

        $saved = [];
        foreach ($defaults as $role => $keys) {
            $saved[$role] = [];
            foreach ($keys as $k => $defaultVal) {
                if ($role !== 'Admin SCM' && isset($permissions[$role][$k])) {
                    $saved[$role][$k] = (bool) $permissions[$role][$k];
                } else {
                    $saved[$role][$k] = $defaultVal;
                }
            }
        }

        $settings['role_permissions'] = $saved;
        $this->settings->saveSettingsData($settings);

        return response()->json([
            'success' => true,
            'message' => 'Hak akses dan perizinan role berhasil disimpan.',
            'permissions' => $saved
        ]);
    }

    /**
     * POST /api/admin/settings
     * Update settings by Admin
     */
    public function updateSettings(Request $request)
    {
        $validated = $request->validate([
            'tax_rate_standard' => 'nullable|numeric',
        ]);

        $settings = $this->settings->getSettingsData();

        if ($request->has('tax_rate_standard')) {
            $settings['tax_rate_standard'] = (int) $request->input('tax_rate_standard');
        }

        $this->settings->saveSettingsData($settings);

        return response()->json([
            'success' => true,
            'message' => 'Pengaturan sistem berhasil diperbarui.',
            'settings' => $settings
        ]);
    }
}
