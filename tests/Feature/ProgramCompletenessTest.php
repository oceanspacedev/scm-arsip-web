<?php

namespace Tests\Feature;

use App\Models\Program;
use App\Models\ProgramDocument;
use Illuminate\Http\UploadedFile;
use Tests\ScmApiTestCase;

class ProgramCompletenessTest extends ScmApiTestCase
{
    public function test_price_protection_and_bonus_are_complete_without_faktur_pajak(): void
    {
        foreach (['Price Protection', 'Price Production', 'Bonus'] as $idx => $category) {
            $id = 'PRG-NOFP-' . ($idx + 1);
            $program = Program::create([
                'id' => $id,
                'title' => "Program {$category}",
                'supplier' => 'PT Vendor Test',
                'category' => $category,
                'status' => 'Perlu Tindakan',
            ]);

            $this->post("/api/programs/{$id}/documents", [
                'document_type' => 'invoice',
                'async_ai' => true,
                'file' => UploadedFile::fake()->create('invoice.pdf', 10, 'application/pdf'),
            ], ['Accept' => 'application/json'])->assertOk();

            $this->assertSame('Perlu Tindakan', $program->fresh()->status);

            $this->post("/api/programs/{$id}/documents", [
                'document_type' => 'mou',
                'async_ai' => true,
                'file' => UploadedFile::fake()->create('memo.pdf', 10, 'application/pdf'),
            ], ['Accept' => 'application/json'])->assertOk();

            $this->assertSame('Lengkap', $program->fresh()->status);
        }
    }

    public function test_rebate_still_requires_faktur_pajak_to_be_complete(): void
    {
        $program = Program::create([
            'id' => 'PRG-REBATE',
            'title' => 'Program Rebate',
            'supplier' => 'PT Vendor Test',
            'category' => 'Rebate',
            'status' => 'Perlu Tindakan',
        ]);

        ProgramDocument::create(['id' => 'doc-r-inv', 'program_id' => $program->id, 'type' => 'invoice', 'file_name' => 'inv.pdf']);
        ProgramDocument::create(['id' => 'doc-r-memo', 'program_id' => $program->id, 'type' => 'memo', 'file_name' => 'memo.pdf']);
        $program->syncDocumentStatus();

        $this->assertSame('Perlu Tindakan', $program->fresh()->status);
    }

    public function test_changing_category_to_bonus_or_back_syncs_document_status(): void
    {
        $program = Program::create([
            'id' => 'PRG-CAT-SWAP',
            'title' => 'Program Ganti Kategori',
            'supplier' => 'PT Vendor Test',
            'category' => 'Purchase Order',
            'status' => 'Perlu Tindakan',
        ]);

        ProgramDocument::create(['id' => 'doc-s-inv', 'program_id' => $program->id, 'type' => 'invoice', 'file_name' => 'inv.pdf']);
        ProgramDocument::create(['id' => 'doc-s-memo', 'program_id' => $program->id, 'type' => 'memo', 'file_name' => 'memo.pdf']);

        $this->putJson("/api/programs/{$program->id}", ['category' => 'Bonus'])->assertOk();
        $this->assertSame('Lengkap', $program->fresh()->status);

        $this->putJson("/api/programs/{$program->id}", ['category' => 'Purchase Order'])->assertOk();
        $this->assertSame('Perlu Tindakan', $program->fresh()->status);
    }
}
