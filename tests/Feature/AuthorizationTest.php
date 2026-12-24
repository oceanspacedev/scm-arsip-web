<?php

namespace Tests\Feature;

use App\Models\Program;
use App\Models\ProgramDocument;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Tests\ScmApiTestCase;

class AuthorizationTest extends ScmApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Program::create(['id' => 'P1', 'title' => 'Semula', 'supplier' => 'Vendor', 'invoice_no' => 'INV1']);
    }

    public function test_guests_cannot_read_private_data_or_change_any_scm_resource(): void
    {
        Auth::logout();
        $this->assertGuest();
        $this->putJson('/api/programs/P1', ['title' => 'Ubah'])->assertUnauthorized();
        $this->withHeader('X-User-Role', 'Admin SCM');
        foreach ([
            'GET' => ['programs', 'programs/P1', 'programs/raw-imports', 'programs/P1/documents/1/file',
                'admin/users', 'admin/role-permissions', 'master-data', 'document-logs', 'auth/me', 'auth/permissions'],
            'POST' => ['programs', 'programs/import', 'programs/P1/documents', 'programs/P1/documents/1/analyze',
                'admin/users', 'admin/users/1/approve', 'admin/users/1/reject', 'admin/settings', 'admin/role-permissions',
                'master-data', 'master-data/item', 'master-data/update-item', 'master-data/delete-item',
                'master-data/reset', 'documents/auto-upload', 'document-logs/1/skip'],
            'PUT' => ['programs/P1', 'admin/users/1'],
            'DELETE' => ['programs/P1', 'programs/P1/documents/1', 'programs/raw-imports/1', 'admin/users/1'],
        ] as $method => $paths) {
            foreach ($paths as $path) {
                $this->json($method, '/api/'.$path, ['user_role' => 'Admin SCM', 'title' => 'Ubah'])->assertUnauthorized();
            }
        }
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Semula']);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_warehouse_account_cannot_override_permissions_or_grant_itself_access(): void
    {
        $user = $this->signInAs('Staff Gudang');
        $this->withHeader('X-User-Role', 'Admin SCM');
        $this->putJson('/api/programs/P1', ['title' => 'Ubah', 'user_role' => 'Admin SCM'])->assertForbidden();
        $this->deleteJson('/api/programs/P1')->assertForbidden();
        $this->postJson('/api/programs')->assertForbidden();
        $this->postJson('/api/programs/import')->assertForbidden();
        $this->postJson('/api/programs/P1/documents', ['document_type' => 'invoice'])->assertForbidden();
        $this->postJson('/api/programs/P1/documents/1/analyze')->assertForbidden();
        $this->putJson('/api/admin/users/'.$user->id, ['role' => 'Admin SCM'])->assertForbidden();
        $this->postJson('/api/admin/role-permissions')->assertForbidden();
        $this->postJson('/api/admin/settings')->assertForbidden();
        $this->postJson('/api/master-data/item', ['type' => 'ppn_rules'])->assertForbidden();
        $this->getJson('/api/admin/users')->assertForbidden();
        $this->getJson('/api/auth/permissions')->assertOk()->assertJsonMissingPath('permissions.Admin SCM');
        $this->assertSame('Staff Gudang', $user->fresh()->role);
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Semula']);
    }

    public function test_mixed_updates_are_atomic_and_finance_can_edit_only_financial_fields(): void
    {
        $this->signInAs('Staff Finance');
        $this->putJson('/api/programs/P1', ['program_name' => 'Ubah', 'invoice_number' => 'INV2'])->assertForbidden();
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Semula', 'invoice_no' => 'INV1']);
        $this->putJson('/api/programs/P1', ['invoice_number' => 'INV2'])->assertOk();
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'invoice_no' => 'INV2']);
    }

    public function test_settings_control_actual_edit_and_import_permissions(): void
    {
        $this->postJson('/api/admin/role-permissions', [
            'permissions' => ['Staff SCM' => ['edit_finance' => false]],
        ])->assertOk();
        $this->signInAs('Staff SCM');
        $this->putJson('/api/programs/P1', ['title' => 'Baru'])->assertOk();
        $this->putJson('/api/programs/P1', ['invoice_no' => 'INV3'])->assertForbidden();
        $this->postJson('/api/programs/import', ['programs' => [['id' => 'P1', 'invoice_no' => 'INV3']]])->assertForbidden();
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Baru', 'invoice_no' => 'INV1']);
    }

    public function test_adding_a_program_option_cannot_overwrite_existing_supplier_details(): void
    {
        $this->signInAs('Staff SCM');
        $payload = ['type' => 'suppliers', 'item' => ['name' => 'Vendor Baru', 'phone' => '081111']];
        $this->postJson('/api/master-data/item', $payload)->assertOk();
        $payload['item']['phone'] = '082222';
        $this->postJson('/api/master-data/item', $payload)->assertForbidden();
        $this->getJson('/api/master-data')->assertJsonFragment(['phone' => '081111']);
    }

    public function test_document_deletion_requires_both_the_correct_parent_and_permission(): void
    {
        Program::create(['id' => 'P2', 'title' => 'Lain', 'supplier' => 'Vendor']);
        ProgramDocument::create(['id' => 'd1', 'type' => 'invoice', 'file_name' => 'a.pdf', 'program_id' => 'P1', 'uploaded_at' => now()]);
        $this->deleteJson('/api/programs/P2/documents/d1')->assertNotFound();
        $this->signInAs('Staff Gudang');
        $this->deleteJson('/api/programs/P1/documents/d1')->assertForbidden();
        $this->assertDatabaseHas('program_documents', ['id' => 'd1']);
    }

    public function test_disabled_pending_or_unknown_role_is_denied_even_with_a_session(): void
    {
        foreach ([['Admin SCM', 'rejected'], ['Staff SCM', 'pending'], ['Other admin', 'approved']] as [$role, $status]) {
            $this->signInAs($role, status: $status);
            $this->putJson('/api/programs/P1', ['title' => 'Ubah'])->assertForbidden();
            $this->assertGuest();
        }
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Semula']);
    }

    public function test_password_session_and_logout_control_write_access(): void
    {
        Auth::logout();
        $this->postJson('/api/auth/validate-password', ['email' => User::first()->email, 'password' => 'password'])->assertOk();
        $this->getJson('/api/auth/me')->assertOk();
        $this->putJson('/api/programs/P1', ['title' => 'Tersimpan'])->assertOk();
        $this->postJson('/api/auth/logout')->assertOk();
        $this->putJson('/api/programs/P1', ['title' => 'Ubah'])->assertUnauthorized();
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Tersimpan']);
    }

    public function test_csrf_is_enforced_for_web_sessions_but_whms_still_uses_a_token(): void
    {
        // Laravel melewati CSRF dalam mode testing. Aktifkan middleware untuk permintaan ini.
        $this->app['env'] = 'local';
        config(['services.whms.token' => 'test-whms']);
        $this->postJson('/api/integrations/whms/documents')->assertUnauthorized();
        $this->putJson('/api/programs/P1', ['title' => 'Ubah'])->assertStatus(419);
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Semula']);
        $token = $this->get('/api/auth/me')->getCookie('XSRF-TOKEN', false)->getValue();
        $this->withHeader('X-XSRF-TOKEN', $token)->putJson('/api/programs/P1', ['title' => 'Valid'])->assertOk();
        $this->assertDatabaseHas('programs', ['id' => 'P1', 'title' => 'Valid']);
    }

    public function test_private_import_copy_is_only_downloadable_with_import_permission(): void
    {
        $response = $this->post('/api/programs/import', [
            'file' => UploadedFile::fake()->createWithContent('contoh.csv', "program_name\nContoh"),
            'programs' => json_encode([['program_name' => 'Contoh']]),
        ])->assertOk();
        $id = $response->json('raw_import.id');
        $name = basename($response->json('raw_import.file_key'));
        $this->assertFileExists(storage_path('app/private/mentahan_excel/'.$name));
        $this->assertFileDoesNotExist(public_path('uploads/mentahan_excel/'.$name));
        $this->get("/api/programs/raw-imports/{$id}/download")->assertDownload('contoh.csv');
        $this->signInAs('Staff Gudang');
        $this->get("/api/programs/raw-imports/{$id}/download")->assertForbidden();
        Auth::logout();
        $this->get("/api/programs/raw-imports/{$id}/download")->assertUnauthorized();
    }
}
