<?php

namespace App\Services;

use Illuminate\Support\Facades\File;

class ScmSettings
{
    protected string $settingsFile;

    public function __construct()
    {
        $this->settingsFile = storage_path('app/settings.json');
    }

    public static function getDefaultPermissions(): array
    {
        return [
            'Admin SCM' => [
                'view_dashboard' => true,
                'view_programs' => true,
                'view_master_columns' => true,
                'view_finance_columns' => true,
                'add_program' => true,
                'edit_purchase' => true,
                'edit_finance' => true,
                'delete_program' => true,
                'import_program' => true,
                'export_program' => true,
                'upload_memo' => true,
                'upload_invoice' => true,
                'upload_faktur' => true,
                'delete_memo' => true,
                'delete_finance_doc' => true,
            ],
            'Staff SCM' => [
                'view_dashboard' => true,
                'view_programs' => true,
                'view_master_columns' => true,
                'view_finance_columns' => true,
                'add_program' => true,
                'edit_purchase' => true,
                'edit_finance' => true,
                'delete_program' => false,
                'import_program' => true,
                'export_program' => true,
                'upload_memo' => true,
                'upload_invoice' => true,
                'upload_faktur' => true,
                'delete_memo' => true,
                'delete_finance_doc' => true,
            ],
            'Staff Gudang' => [
                'view_dashboard' => true,
                'view_programs' => true,
                'view_master_columns' => true,
                'view_finance_columns' => false,
                'add_program' => false,
                'edit_purchase' => false,
                'edit_finance' => false,
                'delete_program' => false,
                'import_program' => false,
                'export_program' => false,
                'upload_memo' => true,
                'upload_invoice' => false,
                'upload_faktur' => false,
                'delete_memo' => true,
                'delete_finance_doc' => false,
            ],
            'Staff Finance' => [
                'view_dashboard' => true,
                'view_programs' => true,
                'view_master_columns' => true,
                'view_finance_columns' => true,
                'add_program' => false,
                'edit_purchase' => false,
                'edit_finance' => true,
                'delete_program' => false,
                'import_program' => false,
                'export_program' => false,
                'upload_memo' => false,
                'upload_invoice' => true,
                'upload_faktur' => true,
                'delete_memo' => false,
                'delete_finance_doc' => true,
            ],
        ];
    }

    /**
     * Read system settings from JSON file
     */
    public function getSettingsData(): array
    {
        $defaultSettings = [
            'tax_rate_standard' => 11,
            'faktur_validation' => true,
            'role_permissions' => self::getDefaultPermissions(),
        ];

        if (File::exists($this->settingsFile)) {
            $data = json_decode(File::get($this->settingsFile), true, flags: JSON_THROW_ON_ERROR);
            return array_merge($defaultSettings, $data);
        }

        return $defaultSettings;
    }

    /**
     * Save system settings to JSON file
     */
    public function saveSettingsData(array $settings): void
    {
        $dir = dirname($this->settingsFile);
        if (!File::exists($dir)) {
            File::makeDirectory($dir, 0755, true);
        }
        File::replace($this->settingsFile, json_encode($settings, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
    }

    public function permissions(): array
    {
        $permissions = self::getDefaultPermissions();
        $overrides = $this->getSettingsData()['role_permissions'];
        foreach ($permissions as $role => $defaults) {
            if ($role !== 'Admin SCM' && isset($overrides[$role])) {
                $permissions[$role] = array_replace($defaults, array_intersect_key($overrides[$role], $defaults));
            }
        }

        return $permissions;
    }
}
