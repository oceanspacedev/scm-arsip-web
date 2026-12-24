<?php

namespace Tests\Feature;

use App\Models\DocumentUploadLog;
use App\Models\Program;
use App\Models\ProgramDocument;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class WhmsIntegrationTest extends TestCase
{
    use RefreshDatabase;

    private const TOKEN = 'whms-test-token';

    private const DOC_UUID = '6f1c2b9e-3d4a-4c8b-9e2f-1a2b3c4d5e6f';

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.whms.token' => self::TOKEN]);
        Storage::fake('arsip_documents');
    }

    public function test_requests_without_a_valid_token_are_rejected()
    {
        $this->getJson('/api/integrations/whms/programs?kode_gudang=GDG-BDG-01')->assertStatus(401);

        $this->withToken('salah')
            ->getJson('/api/integrations/whms/programs?kode_gudang=GDG-BDG-01')
            ->assertStatus(401);
    }

    public function test_lists_only_programs_of_the_requested_warehouse()
    {
        $withMemo = $this->makeProgram('PRG-1', 'GDG-BDG-01', 'PO-001');
        $this->makeProgram('PRG-2', 'GDG-BDG-01', 'PO-002');
        $this->makeProgram('PRG-3', 'GDG-SBY-02', 'PO-003');
        $this->makeDocument($withMemo, 'memo');

        $response = $this->withToken(self::TOKEN)
            ->getJson('/api/integrations/whms/programs?kode_gudang='.urlencode(' gdg-bdg-01 '))
            ->assertOk();

        // Program yang belum punya Memo/DO tampil lebih dulu
        $this->assertSame(['PRG-2', 'PRG-1'], array_column($response->json('programs'), 'id'));
        $this->assertSame([false, true], array_map('boolval', array_column($response->json('programs'), 'has_memo')));
    }

    public function test_lists_programs_of_all_warehouses_when_no_code_is_given()
    {
        $this->makeProgram('PRG-1', 'GDG-BDG-01', 'PO-001');
        $this->makeProgram('PRG-2', 'GDG-SBY-02', 'PO-002');
        Program::create(['id' => 'PRG-3', 'title' => 'Tanpa gudang', 'supplier' => 'PT Vendor Test', 'category' => 'Lainnya']);

        $response = $this->withToken(self::TOKEN)
            ->getJson('/api/integrations/whms/programs')
            ->assertOk();

        $ids = array_column($response->json('programs'), 'id');
        sort($ids);
        $this->assertSame(['PRG-1', 'PRG-2'], $ids);
    }

    public function test_stores_memo_for_a_program_of_the_same_warehouse()
    {
        $program = $this->makeProgram('PRG-1', 'GDG-BDG-01', 'PO-001');
        $this->makeDocument($program, 'invoice');
        $this->makeDocument($program, 'faktur');

        $this->sendMemo('PRG-1', 'GDG-BDG-01', self::DOC_UUID)
            ->assertCreated()
            ->assertJsonPath('document_id', 'whms-'.self::DOC_UUID);

        $document = ProgramDocument::findOrFail('whms-'.self::DOC_UUID);
        $this->assertSame('memo', $document->type);
        $this->assertSame('memo-po-001.pdf', $document->file_name);
        $this->assertStringEndsWith('.pdf', $document->file_path);
        Storage::disk('arsip_documents')->assertExists(basename($document->file_path));
        $this->assertSame('Lengkap', $program->fresh()->status);
    }

    public function test_rejects_a_program_that_belongs_to_another_warehouse()
    {
        $this->makeProgram('PRG-1', 'GDG-SBY-02', 'PO-001');

        $this->sendMemo('PRG-1', 'GDG-BDG-01', self::DOC_UUID)->assertNotFound();

        $this->assertSame(0, ProgramDocument::count());
    }

    public function test_resending_the_same_whms_document_does_not_duplicate_it()
    {
        $this->makeProgram('PRG-1', 'GDG-BDG-01', 'PO-001');

        $this->sendMemo('PRG-1', 'GDG-BDG-01', self::DOC_UUID)->assertCreated();
        $this->sendMemo('PRG-1', 'GDG-BDG-01', self::DOC_UUID)->assertOk()->assertJsonPath('document_id', 'whms-'.self::DOC_UUID);

        $this->assertSame(1, ProgramDocument::count());
    }

    public function test_rejects_files_that_are_not_pdf_or_images()
    {
        $this->makeProgram('PRG-1', 'GDG-BDG-01', 'PO-001');

        $this->sendMemo('PRG-1', 'GDG-BDG-01', self::DOC_UUID, UploadedFile::fake()->create('shell.php', 1, 'application/x-php'))
            ->assertStatus(422);

        $this->assertSame(0, ProgramDocument::count());
    }

    public function test_purchase_order_endpoints_require_valid_token()
    {
        $this->getJson('/api/integrations/whms/purchase-orders')->assertStatus(401);
        $this->postJson('/api/integrations/whms/purchase-orders/documents', [])->assertStatus(401);
    }

    public function test_lists_only_purchase_orders_newest_first_without_tax_fields()
    {
        $older = $this->makeProgram('PRG-1', 'GDG-BDG-01', '2609000804', 'PURCHASE ORDER', now()->subDays(2));
        $older->update([
            'supplier' => 'PT. ARIS KEEP GOING',
            'title' => 'Program Dealer C100i',
            'total_amount' => 162030000,
            'npwp' => '01.234.567.8-901.000',
            'dpp_amount' => 145972973,
            'ppn_amount' => 16057027,
            'invoice_no' => 'INV/2026/001',
        ]);
        $this->makeDocument($older, 'memo');

        // Huruf besar/kecil dan spasi di tepi kategori diabaikan; kode gudang boleh kosong
        $newer = Program::create([
            'id' => 'PRG-2',
            'title' => 'Program Dealer Tanpa Gudang',
            'supplier' => 'PT. SUMBER MAKMUR',
            'po_sj_number' => 'PO 2610000999',
            'total_amount' => 28496937,
            'category' => ' Purchase Order ',
        ]);

        // Bukan PO (rebate, price protection) dan PO tanpa nomor tidak ikut
        $this->makeProgram('PRG-REBATE', 'GDG-BDG-01', '2609000805', 'Rebate');
        Program::create(['id' => 'PRG-NO-PO', 'title' => 'Tanpa PO', 'supplier' => 'PT. KOSONG', 'category' => 'PURCHASE ORDER']);

        $all = $this->withToken(self::TOKEN)
            ->getJson('/api/integrations/whms/purchase-orders')
            ->assertOk();

        $this->assertSame([$newer->id, $older->id], array_column($all->json('purchase_orders'), 'id'));
        $fields = [
            'id', 'po_sj_number', 'title', 'supplier', 'company_name', 'kode_gudang', 'brand', 'category',
            'total_amount', 'status', 'created_at', 'memo_count', 'has_memo',
        ];
        sort($fields);
        foreach ($all->json('purchase_orders') as $row) {
            $keys = array_keys($row);
            sort($keys);
            $this->assertSame($fields, $keys);
        }
        $this->assertSame('PT. SUMBER MAKMUR', $all->json('purchase_orders.0.supplier'));
        $this->assertEquals(28496937, $all->json('purchase_orders.0.total_amount'));
        $this->assertSame(0, $all->json('purchase_orders.0.memo_count'));
        $this->assertFalse($all->json('purchase_orders.0.has_memo'));
        $this->assertSame(1, $all->json('purchase_orders.1.memo_count'));
        $this->assertTrue($all->json('purchase_orders.1.has_memo'));

        // Pencarian berdasarkan No. PO
        $byPo = $this->withToken(self::TOKEN)
            ->getJson('/api/integrations/whms/purchase-orders?q=2609000804')
            ->assertOk();
        $this->assertSame(['PRG-1'], array_column($byPo->json('purchase_orders'), 'id'));
        $this->assertSame('PT. ARIS KEEP GOING', $byPo->json('purchase_orders.0.supplier'));
        $this->assertEquals(162030000, $byPo->json('purchase_orders.0.total_amount'));

        // Pencarian berdasarkan nama supplier
        $bySupplier = $this->withToken(self::TOKEN)
            ->getJson('/api/integrations/whms/purchase-orders?q=sumber%20makmur')
            ->assertOk();
        $this->assertSame(['PRG-2'], array_column($bySupplier->json('purchase_orders'), 'id'));
    }

    public function test_stores_all_three_purchase_order_photos_into_memo_do_using_s3_when_configured()
    {
        $this->withFakeS3(function () {
            $program = $this->makeProgram('PRG-PO-1', 'RF', '2609000804', 'PURCHASE ORDER');
            $program->update(['supplier' => 'PT. ARIS KEEP GOING']);
            $this->makeDocument($program, 'invoice');
            $this->makeDocument($program, 'faktur');

            $response = $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'program_id' => $program->id,
                'purchase_order_id' => '55',
                'uploaded_by' => 'Anna',
                'foto_do' => UploadedFile::fake()->image('do.jpg'),
                'foto_resi' => UploadedFile::fake()->image('resi.jpg'),
                'foto_penerimaan' => UploadedFile::fake()->image('penerimaan.png'),
            ], ['Accept' => 'application/json']);

            $response->assertCreated()
                ->assertJsonPath('program_id', 'PRG-PO-1')
                ->assertJsonPath('po_sj_number', '2609000804')
                ->assertJsonPath('supplier', 'PT. ARIS KEEP GOING')
                ->assertJsonPath('program_status', 'Lengkap');

            $this->assertCount(3, $response->json('documents'));
            $this->assertSame(
                ['whms-po-55-do', 'whms-po-55-resi', 'whms-po-55-penerimaan'],
                array_column($response->json('documents'), 'document_id'),
            );
            $this->assertSame(['created', 'created', 'created'], array_column($response->json('documents'), 'status'));

            $docs = ProgramDocument::where('program_id', $program->id)->where('type', 'memo')->get()->keyBy('id');
            $this->assertCount(3, $docs);
            $this->assertSame('Foto DO - 2609000804.jpg', $docs['whms-po-55-do']->file_name);
            $this->assertSame('Foto Resi - 2609000804.jpg', $docs['whms-po-55-resi']->file_name);
            $this->assertSame('Foto Penerimaan - 2609000804.png', $docs['whms-po-55-penerimaan']->file_name);
            $this->assertStringStartsWith('dokumen_program/PRG-PO-1/doc_', $docs['whms-po-55-do']->file_path);

            $this->assertSame(3, DocumentUploadLog::where('source', DocumentUploadLog::SOURCE_WHMS)
                ->where('program_id', $program->id)
                ->where('document_type', 'mou')
                ->where('uploaded_by', 'Anna')
                ->count());
        });
    }

    public function test_photos_of_two_deliveries_for_one_purchase_order_are_told_apart_by_do_number()
    {
        $this->withFakeS3(function () {
            $program = $this->makeProgram('PRG-PO-3', 'RF', '2612000260', 'PURCHASE ORDER');

            foreach (['88' => 'DLIDN26122100027', '89' => 'TMI/2612/00918'] as $id => $noDo) {
                $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                    'program_id' => $program->id,
                    'purchase_order_id' => (string) $id,
                    'no_do' => $noDo,
                    'foto_do' => UploadedFile::fake()->image('do.jpg'),
                ], ['Accept' => 'application/json'])->assertCreated();
            }

            $this->assertEqualsCanonicalizing(
                ['Foto DO DLIDN26122100027 - 2612000260.jpg', 'Foto DO TMI-2612-00918 - 2612000260.jpg'],
                ProgramDocument::where('program_id', $program->id)->pluck('file_name')->all(),
            );
        });
    }

    public function test_purchase_order_photos_are_idempotent_and_can_be_replaced()
    {
        $this->withFakeS3(function () {
            $program = $this->makeProgram('PRG-PO-2', 'RF', 'PO/2026/002', 'PURCHASE ORDER');

            // Upload pertama
            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'program_id' => $program->id,
                'purchase_order_id' => '77',
                'foto_do' => UploadedFile::fake()->image('do-1.jpg'),
            ], ['Accept' => 'application/json'])
                ->assertCreated()
                ->assertJsonPath('documents.0.status', 'created');

            $firstPath = ProgramDocument::findOrFail('whms-po-77-do')->file_path;

            // Retry tanpa replace -> tidak duplikat, file lama tetap
            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'program_id' => $program->id,
                'purchase_order_id' => '77',
                'foto_do' => UploadedFile::fake()->image('do-retry.jpg'),
            ], ['Accept' => 'application/json'])
                ->assertOk()
                ->assertJsonPath('documents.0.status', 'existing');

            $this->assertSame($firstPath, ProgramDocument::findOrFail('whms-po-77-do')->file_path);
            $this->assertSame(1, ProgramDocument::count());

            // Replace=1 -> file diganti, file lama dihapus di S3
            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'program_id' => $program->id,
                'purchase_order_id' => '77',
                'replace' => '1',
                'foto_do' => UploadedFile::fake()->image('do-new.png'),
            ], ['Accept' => 'application/json'])
                ->assertOk()
                ->assertJsonPath('documents.0.status', 'replaced')
                ->assertJsonPath('documents.0.file_name', 'Foto DO - PO-2026-002.png');

            $newPath = ProgramDocument::findOrFail('whms-po-77-do')->file_path;
            $this->assertNotSame($firstPath, $newPath);
            Http::assertSent(fn ($request) => $request->method() === 'DELETE' && str_ends_with($request->url(), '/'.$firstPath));
        });
    }

    public function test_purchase_order_upload_matches_po_number_and_rejects_ambiguous_or_empty_files()
    {
        $this->withFakeS3(function () {
            $this->makeProgram('PRG-U1', 'RF', 'PO 2610000111', 'PURCHASE ORDER');
            // Nomor sama di program yang bukan Purchase Order tidak ikut dicocokkan
            $this->makeProgram('PRG-REBATE', 'RF', '2610000111', 'Rebate');

            // Tanpa file apa pun -> 422
            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'po_sj_number' => '2610000111',
                'purchase_order_id' => '88',
            ], ['Accept' => 'application/json'])->assertStatus(422);

            // Cocok tunggal lewat po_sj_number: "2610000111" = "PO 2610000111"
            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'po_sj_number' => ' 2610000111 ',
                'purchase_order_id' => '88',
                'foto_do' => UploadedFile::fake()->image('do.jpg'),
            ], ['Accept' => 'application/json'])
                ->assertCreated()
                ->assertJsonPath('program_id', 'PRG-U1');

            // PT MSI "PO 2610000111" dan CV Top Selular "2610000111" -> 422 beserta candidates, tidak memilih salah satu
            $this->makeProgram('PRG-U2', 'SG', '2610000111', 'Purchase Order');

            $response = $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'po_sj_number' => 'PO2610000111',
                'purchase_order_id' => '89',
                'foto_do' => UploadedFile::fake()->image('do.jpg'),
            ], ['Accept' => 'application/json'])
                ->assertStatus(422);

            $ids = array_column($response->json('candidates'), 'id');
            sort($ids);
            $this->assertSame(['PRG-U1', 'PRG-U2'], $ids);
            $this->assertNull(ProgramDocument::find('whms-po-89-do'));
        });
    }

    public function test_photos_move_to_the_new_program_when_the_po_is_swapped_with_or_without_replace()
    {
        $this->withFakeS3(function () {
            $wrong = $this->makeProgram('PRG-SALAH', 'RF', '2609000001', 'PURCHASE ORDER');
            $right = $this->makeProgram('PRG-BENAR', 'RF', '2609000002', 'PURCHASE ORDER');
            foreach ([$wrong, $right] as $program) {
                $this->makeDocument($program, 'invoice');
                $this->makeDocument($program, 'faktur');
            }

            $this->sendPurchaseOrderPhoto($wrong, replace: false)->assertCreated();
            $firstPath = ProgramDocument::findOrFail('whms-po-'.self::DOC_UUID.'-do')->file_path;
            $this->assertSame('Lengkap', $wrong->fresh()->status);

            // Link yang sama di WMS kini menunjuk PO lain: foto pindah walau tanpa replace
            $this->sendPurchaseOrderPhoto($right, replace: false)
                ->assertOk()
                ->assertJsonPath('documents.0.status', 'moved')
                ->assertJsonPath('program_id', 'PRG-BENAR');

            $document = ProgramDocument::findOrFail('whms-po-'.self::DOC_UUID.'-do');
            $this->assertSame('PRG-BENAR', $document->program_id);
            $this->assertStringStartsWith('dokumen_program/PRG-BENAR/', $document->file_path);
            $this->assertSame('Lengkap', $right->fresh()->status);
            $this->assertSame('Perlu Tindakan', $wrong->fresh()->status);
            $this->assertFalse($wrong->documents()->where('type', 'memo')->exists());
            Http::assertSent(fn ($request) => $request->method() === 'DELETE' && str_ends_with($request->url(), '/'.$firstPath));

            // Berkas tetap terbuka lewat URL dokumen di program barunya
            $viewer = User::factory()->create(['role' => 'Admin SCM', 'status' => 'approved']);
            $this->actingAs($viewer)->get(parse_url($document->file_url, PHP_URL_PATH))->assertOk();

            // Dengan replace pun sama
            $this->sendPurchaseOrderPhoto($wrong, replace: true)
                ->assertOk()
                ->assertJsonPath('documents.0.status', 'moved');

            $this->assertSame('PRG-SALAH', ProgramDocument::findOrFail('whms-po-'.self::DOC_UUID.'-do')->program_id);
            $this->assertSame('Lengkap', $wrong->fresh()->status);
            $this->assertSame('Perlu Tindakan', $right->fresh()->status);
            $this->assertSame(5, ProgramDocument::count());
        });
    }

    private function sendPurchaseOrderPhoto(Program $program, bool $replace)
    {
        return $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
            'program_id' => $program->id,
            'purchase_order_id' => self::DOC_UUID,
            'replace' => $replace ? '1' : '0',
            'foto_do' => UploadedFile::fake()->image('do.jpg'),
        ], ['Accept' => 'application/json']);
    }

    private function withFakeS3(callable $callback): void
    {
        $env = [
            'AWS_ENDPOINT' => 'https://s3.test',
            'AWS_ACCESS_KEY_ID' => 'test-key',
            'AWS_SECRET_ACCESS_KEY' => 'test-secret',
            'AWS_BUCKET' => 'SCM',
            'AWS_URL' => 'https://s3.test/scm',
        ];
        $original = [];
        foreach (array_keys($env) as $key) {
            $original[$key] = $_SERVER[$key] ?? null;
            $_SERVER[$key] = $_ENV[$key] = $env[$key];
            putenv("{$key}={$env[$key]}");
        }

        Http::fake(['s3.test/*' => Http::response('', 200)]);

        try {
            $callback();
        } finally {
            foreach ($original as $key => $value) {
                if ($value === null) {
                    unset($_SERVER[$key], $_ENV[$key]);
                    putenv($key);
                } else {
                    $_SERVER[$key] = $_ENV[$key] = $value;
                    putenv("{$key}={$value}");
                }
            }
        }
    }

    private function sendMemo(string $programId, string $kodeGudang, string $whmsDocumentId, ?UploadedFile $file = null)
    {
        return $this->withToken(self::TOKEN)->post('/api/integrations/whms/documents', [
            'program_id' => $programId,
            'kode_gudang' => $kodeGudang,
            'whms_document_id' => $whmsDocumentId,
            'uploaded_by' => 'Petugas Gudang',
            'file' => $file ?? UploadedFile::fake()->create('memo-po-001.pdf', 120, 'application/pdf'),
        ], ['Accept' => 'application/json']);
    }

    private function makeProgram(string $id, string $kodeGudang, string $po, string $category = 'Lainnya', ?\DateTimeInterface $createdAt = null): Program
    {
        $program = Program::create([
            'id' => $id,
            'title' => "Program {$id}",
            'supplier' => 'PT Vendor Test',
            'kode_gudang' => $kodeGudang,
            'po_sj_number' => $po,
            'category' => $category,
        ]);

        if ($createdAt) {
            $program->forceFill(['created_at' => $createdAt])->save();
        }

        return $program;
    }

    private function makeDocument(Program $program, string $type): ProgramDocument
    {
        return ProgramDocument::create([
            'id' => "doc-{$program->id}-{$type}",
            'program_id' => $program->id,
            'type' => $type,
            'file_name' => "{$type}.pdf",
            'file_path' => "uploads/documents/{$type}.pdf",
            'uploaded_at' => now(),
        ]);
    }
}
