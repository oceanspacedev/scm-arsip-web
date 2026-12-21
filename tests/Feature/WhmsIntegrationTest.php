<?php

namespace Tests\Feature;

use App\Models\DocumentUploadLog;
use App\Models\Program;
use App\Models\ProgramDocument;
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

    public function test_lists_purchase_orders_with_supplier_and_supports_search_even_without_warehouse_code()
    {
        $withMemo = $this->makeProgram('PRG-1', 'GDG-BDG-01', '2609000804');
        $withMemo->update(['supplier' => 'PT. ARIS KEEP GOING', 'title' => 'Program Dealer C100i', 'total_amount' => 162030000]);
        $this->makeDocument($withMemo, 'memo');

        $noWarehouse = Program::create([
            'id' => 'PRG-2',
            'title' => 'Program Dealer Tanpa Gudang',
            'supplier' => 'PT. SUMBER MAKMUR',
            'po_sj_number' => '2610000999',
            'total_amount' => 28496937,
            'category' => 'Marketing',
        ]);

        Program::create([
            'id' => 'PRG-NO-PO',
            'title' => 'Tanpa PO',
            'supplier' => 'PT. KOSONG',
            'category' => 'Lainnya',
        ]);

        // Semua PO yang punya po_sj_number ikut tampil (termasuk tanpa kode_gudang), yang belum punya Memo di atas
        $all = $this->withToken(self::TOKEN)
            ->getJson('/api/integrations/whms/purchase-orders')
            ->assertOk();

        $this->assertSame([$noWarehouse->id, $withMemo->id], array_column($all->json('purchase_orders'), 'id'));
        $this->assertSame('PT. SUMBER MAKMUR', $all->json('purchase_orders.0.supplier'));
        $this->assertEquals(28496937, $all->json('purchase_orders.0.total_amount'));
        $this->assertSame(0, $all->json('purchase_orders.0.memo_count'));
        $this->assertSame(1, $all->json('purchase_orders.1.memo_count'));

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
            $program = $this->makeProgram('PRG-PO-1', 'RF', '2609000804');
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

    public function test_purchase_order_photos_are_idempotent_and_can_be_replaced()
    {
        $this->withFakeS3(function () {
            $program = $this->makeProgram('PRG-PO-2', 'RF', 'PO/2026/002');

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
            $this->makeProgram('PRG-U1', 'RF', '2610000111');

            // Tanpa file apa pun -> 422
            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'po_sj_number' => '2610000111',
                'purchase_order_id' => '88',
            ], ['Accept' => 'application/json'])->assertStatus(422);

            // Cocok tunggal lewat po_sj_number
            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'po_sj_number' => ' 2610000111 ',
                'purchase_order_id' => '88',
                'foto_do' => UploadedFile::fake()->image('do.jpg'),
            ], ['Accept' => 'application/json'])
                ->assertCreated()
                ->assertJsonPath('program_id', 'PRG-U1');

            // Duplikat po_sj_number -> 422 beserta candidates
            $this->makeProgram('PRG-U2', 'SG', '2610000111');

            $this->withToken(self::TOKEN)->post('/api/integrations/whms/purchase-orders/documents', [
                'po_sj_number' => '2610000111',
                'purchase_order_id' => '89',
                'foto_do' => UploadedFile::fake()->image('do.jpg'),
            ], ['Accept' => 'application/json'])
                ->assertStatus(422)
                ->assertJsonCount(2, 'candidates');
        });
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

    private function makeProgram(string $id, string $kodeGudang, string $po): Program
    {
        return Program::create([
            'id' => $id,
            'title' => "Program {$id}",
            'supplier' => 'PT Vendor Test',
            'kode_gudang' => $kodeGudang,
            'po_sj_number' => $po,
            'category' => 'Lainnya',
        ]);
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
