<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DocumentUploadLog;
use App\Models\Program;
use App\Models\ProgramDocument;
use App\Services\ProgramDocumentStorage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Endpoint untuk WHMS: petugas gudang mengunggah Memo/DO di WHMS,
 * lalu WHMS meneruskannya ke program (PO/SJ) yang kode gudangnya sama.
 */
class WhmsIntegrationController extends Controller
{
    private const PO_PHOTO_SLOTS = [
        'foto_do' => ['slot' => 'do', 'label' => 'Foto DO'],
        'foto_resi' => ['slot' => 'resi', 'label' => 'Foto Resi'],
        'foto_penerimaan' => ['slot' => 'penerimaan', 'label' => 'Foto Penerimaan'],
    ];

    /**
     * Daftar PO di SCM Arsip untuk pencarian/autocomplete di menu Purchase Order WMS, terbaru dulu.
     * Hanya kategori Purchase Order yang punya No. PO, termasuk yang kode gudangnya masih kosong.
     */
    public function purchaseOrders(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'kode_gudang' => ['nullable', 'string', 'max:50'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:500'],
        ]);

        $query = $this->purchaseOrderPrograms();

        if (filled($validated['kode_gudang'] ?? null)) {
            $this->forWarehouse($query, $validated['kode_gudang']);
        }

        $search = trim((string) ($validated['q'] ?? ''));
        if ($search !== '') {
            $like = '%'.mb_strtolower($search).'%';
            $query->where(function (Builder $inner) use ($like): void {
                $inner->whereRaw('LOWER(po_sj_number) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(title) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(supplier) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(COALESCE(company_name, \'\')) LIKE ?', [$like]);
            });
        }

        $limit = (int) ($validated['limit'] ?? 50);

        // select() harus sebelum withCount(): tanpa itu withCount() memilih semua kolom (programs.*)
        $purchaseOrders = $query
            ->select([
                'id',
                'po_sj_number',
                'title',
                'supplier',
                'company_name',
                'kode_gudang',
                'brand',
                'category',
                'total_amount',
                'status',
                'created_at',
            ])
            ->withCount(['documents as memo_count' => fn (Builder $q) => $q->where('type', 'memo')])
            ->withExists(['documents as has_memo' => fn (Builder $q) => $q->where('type', 'memo')])
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return response()->json([
            'success' => true,
            'purchase_orders' => $purchaseOrders,
        ]);
    }

    /**
     * Terima hingga 3 foto penerimaan dari menu Purchase Order WMS (Foto DO, Foto Resi, Foto Penerimaan).
     * Semuanya disimpan ke kartu Memo/DO (type = 'memo') pada program tujuan. Foto yang sudah ada di
     * program lain (PO di WMS diganti) dipindah ke program tujuan, dengan atau tanpa replace.
     */
    public function storePurchaseOrderDocuments(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'program_id' => ['nullable', 'string', 'required_without:po_sj_number'],
            'po_sj_number' => ['nullable', 'string', 'max:100', 'required_without:program_id'],
            'kode_gudang' => ['nullable', 'string', 'max:50'],
            'purchase_order_id' => ['required', 'string', 'max:100', 'regex:/^[A-Za-z0-9_-]+$/'],
            'no_do' => ['nullable', 'string', 'max:100'],
            'uploaded_by' => ['nullable', 'string', 'max:100'],
            'replace' => ['nullable', 'in:true,false,1,0'],
            'foto_do' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:15360'],
            'foto_resi' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:15360'],
            'foto_penerimaan' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:15360'],
        ]);

        $uploadedFiles = array_filter(
            array_map(fn (string $field) => $request->file($field), array_keys(self::PO_PHOTO_SLOTS)),
        );

        if ($uploadedFiles === []) {
            return response()->json([
                'success' => false,
                'message' => 'Minimal satu file wajib dikirim (foto_do, foto_resi, atau foto_penerimaan).',
            ], 422);
        }

        $resolved = $this->resolvePurchaseOrderProgram($validated);
        if ($resolved instanceof JsonResponse) {
            return $resolved;
        }
        $program = $resolved;

        $replace = $request->boolean('replace');
        $uploadedBy = filled($validated['uploaded_by'] ?? null) ? trim($validated['uploaded_by']) : 'WHMS';
        // Satu PO bisa datang dalam beberapa DO, jadi No. DO di nama berkas membedakan fotonya
        $safeDoLabel = filled($validated['no_do'] ?? null) ? ' '.$this->safeFilenamePart($validated['no_do']) : '';
        $safePoLabel = $this->safeFilenamePart($program->po_sj_number ?: $program->id);

        $results = [];
        $hasCreated = false;
        $previousProgramIds = [];

        foreach (self::PO_PHOTO_SLOTS as $field => $meta) {
            if (! $request->hasFile($field)) {
                continue;
            }

            $documentId = 'whms-po-'.$validated['purchase_order_id'].'-'.$meta['slot'];
            $existing = ProgramDocument::find($documentId);
            $moved = $existing && $existing->program_id !== $program->id;
            if ($moved) {
                $previousProgramIds[] = $existing->program_id;
            }

            if ($existing && ! $replace && ! $moved) {
                $results[] = [
                    'slot' => $meta['slot'],
                    'label' => $meta['label'],
                    'document_id' => $existing->id,
                    'file_name' => $existing->file_name,
                    'file_url' => $existing->file_url,
                    'status' => 'existing',
                ];
                continue;
            }

            $file = $request->file($field);
            $extension = $file->extension() === 'jpeg' ? 'jpg' : $file->extension();
            $displayName = "{$meta['label']}{$safeDoLabel} - {$safePoLabel}.{$extension}";
            $stored = ProgramDocumentStorage::store($file, (string) $program->id);

            if ($existing) {
                $oldPath = $existing->file_path;
                $existing->update([
                    'program_id' => $program->id,
                    'type' => 'memo',
                    'file_name' => $displayName,
                    'file_size' => $stored['size'],
                    'file_path' => $stored['path'],
                    'uploaded_at' => Carbon::now(),
                ]);
                if ($oldPath && $oldPath !== $stored['path']) {
                    ProgramDocumentStorage::delete($oldPath);
                }
                $document = $existing->fresh();
                $slotStatus = $moved ? 'moved' : 'replaced';
                $logReason = $moved
                    ? "Pindah {$meta['label']} dari WMS (Purchase Order)"
                    : "Update {$meta['label']} dari WMS (Purchase Order)";
            } else {
                $document = ProgramDocument::create([
                    'id' => $documentId,
                    'program_id' => $program->id,
                    'type' => 'memo',
                    'file_name' => $displayName,
                    'file_size' => $stored['size'],
                    'file_path' => $stored['path'],
                    'uploaded_at' => Carbon::now(),
                ]);
                $hasCreated = true;
                $slotStatus = 'created';
                $logReason = "Upload {$meta['label']} dari WMS (Purchase Order)";
            }

            DocumentUploadLog::create([
                'program_id' => $program->id,
                'document_id' => $document->id,
                'file_name' => $document->file_name,
                'document_type' => 'mou',
                'source' => DocumentUploadLog::SOURCE_WHMS,
                'status' => 'matched',
                'reason' => $logReason,
                'number' => $program->po_sj_number,
                'uploaded_by' => $uploadedBy,
            ]);

            $results[] = [
                'slot' => $meta['slot'],
                'label' => $meta['label'],
                'document_id' => $document->id,
                'file_name' => $document->file_name,
                'file_url' => $document->file_url,
                'status' => $slotStatus,
            ];
        }

        if ($program->documents()->distinct()->count('type') >= 3) {
            $program->update(['status' => 'Lengkap']);
        }

        // Program asal foto yang dipindah dihitung ulang seperti saat dokumen dihapus
        foreach (Program::findMany(array_unique($previousProgramIds)) as $previous) {
            $previous->markIncompleteIfDocumentsMissing();
        }

        return response()->json([
            'success' => true,
            'program_id' => $program->id,
            'po_sj_number' => $program->po_sj_number,
            'supplier' => $program->supplier,
            'program_status' => $program->fresh()->status,
            'documents' => $results,
        ], $hasCreated ? 201 : 200);
    }

    /**
     * Daftar program (PO/SJ) milik satu kode gudang, atau semua gudang jika kode_gudang tidak dikirim
     * (dipakai admin WHMS untuk upload banyak Memo/DO sekaligus ke berbagai gudang).
     */
    public function programs(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'kode_gudang' => ['nullable', 'string', 'max:50'],
        ]);

        $query = filled($validated['kode_gudang'] ?? null)
            ? $this->forWarehouse(Program::query(), $validated['kode_gudang'])
            : Program::query()->whereNotNull('kode_gudang')->where('kode_gudang', '!=', '');

        $programs = $query
            ->withExists(['documents as has_memo' => fn (Builder $query) => $query->where('type', 'memo')])
            ->orderByDesc('created_at')
            ->limit(1000)
            ->get(['id', 'title', 'po_sj_number', 'company_name', 'supplier', 'kode_gudang', 'status', 'created_at'])
            ->sortBy('has_memo')
            ->values();

        return response()->json([
            'success' => true,
            'programs' => $programs,
        ]);
    }

    /**
     * Terima file Memo/DO dari WHMS untuk satu program.
     */
    public function storeDocument(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'program_id' => ['required', 'string'],
            'kode_gudang' => ['required', 'string', 'max:50'],
            'whms_document_id' => ['required', 'uuid'],
            'uploaded_by' => ['nullable', 'string', 'max:100'],
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:15360'],
        ]);

        $program = $this->forWarehouse(Program::query()->whereKey($validated['program_id']), $validated['kode_gudang'])->first();

        if (! $program) {
            return response()->json([
                'success' => false,
                'message' => 'Program/PO tidak ditemukan untuk kode gudang ini.',
            ], 404);
        }

        // WHMS bisa mengirim ulang dokumen yang sama (retry); jangan buat dokumen ganda
        $documentId = 'whms-'.$validated['whms_document_id'];
        $document = ProgramDocument::find($documentId);

        if (! $document) {
            $file = $request->file('file');
            // Ekstensi diambil dari isi file yang sudah divalidasi, bukan dari nama file kiriman
            $extension = $file->extension() === 'jpeg' ? 'jpg' : $file->extension();
            $storedName = 'doc_'.time().'_'.Str::random(8).'.'.$extension;

            Storage::disk('arsip_documents')->putFileAs('', $file, $storedName);

            $document = ProgramDocument::create([
                'id' => $documentId,
                'program_id' => $program->id,
                'type' => 'memo',
                'file_name' => $file->getClientOriginalName(),
                'file_size' => $this->formatSize($file->getSize()),
                'file_path' => 'uploads/documents/'.$storedName,
                'uploaded_at' => Carbon::now(),
            ]);

            // Sama seperti upload manual: lengkap jika Invoice, Faktur, dan Memo/DO sudah ada
            if ($program->documents()->distinct()->count('type') >= 3) {
                $program->update(['status' => 'Lengkap']);
            }

            DocumentUploadLog::create([
                'program_id' => $program->id,
                'document_id' => $document->id,
                'file_name' => $document->file_name,
                'document_type' => 'mou',
                'source' => DocumentUploadLog::SOURCE_WHMS,
                'status' => 'matched',
                'uploaded_by' => $validated['uploaded_by'] ?? 'WHMS',
            ]);
        }

        return response()->json([
            'success' => true,
            'program_id' => $program->id,
            'document_id' => $document->id,
            'file_url' => $document->file_url,
        ], $document->wasRecentlyCreated ? 201 : 200);
    }

    /**
     * Cari program tujuan untuk dokumen Purchase Order WMS berdasarkan program_id (diutamakan)
     * atau po_sj_number. Validasi kode_gudang hanya dijalankan bila keduanya terisi.
     *
     * @param  array<string, mixed>  $validated
     */
    private function resolvePurchaseOrderProgram(array $validated): Program|JsonResponse
    {
        if (filled($validated['program_id'] ?? null)) {
            $program = Program::find($validated['program_id']);

            if (! $program) {
                return response()->json([
                    'success' => false,
                    'message' => 'Program/PO tidak ditemukan di SCM Arsip.',
                ], 404);
            }

            if (filled($validated['kode_gudang'] ?? null) && filled($program->kode_gudang)) {
                if (mb_strtolower(trim($program->kode_gudang)) !== mb_strtolower(trim($validated['kode_gudang']))) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Kode gudang tidak sesuai dengan Program/PO ini.',
                    ], 404);
                }
            }

            return $program;
        }

        $poNumber = self::normalizePoNumber((string) $validated['po_sj_number']);
        $query = $this->purchaseOrderPrograms()->whereRaw('LOWER(po_sj_number) LIKE ?', ['%'.$poNumber.'%']);

        if (filled($validated['kode_gudang'] ?? null)) {
            $this->forWarehouse($query, $validated['kode_gudang']);
        }

        $matches = $query->get()
            ->filter(fn (Program $p) => self::normalizePoNumber($p->po_sj_number) === $poNumber)
            ->values();

        if ($matches->isEmpty()) {
            return response()->json([
                'success' => false,
                'message' => 'Program dengan No. PO/SJ tersebut tidak ditemukan di SCM Arsip.',
            ], 404);
        }

        if ($matches->count() > 1) {
            return response()->json([
                'success' => false,
                'message' => 'Ditemukan lebih dari satu program dengan No. PO/SJ tersebut. Kirim program_id untuk memastikan tujuan.',
                'candidates' => $matches->map(fn (Program $p) => [
                    'id' => $p->id,
                    'po_sj_number' => $p->po_sj_number,
                    'title' => $p->title,
                    'supplier' => $p->supplier,
                    'company_name' => $p->company_name,
                    'kode_gudang' => $p->kode_gudang,
                ])->values(),
            ], 422);
        }

        return $matches->first();
    }

    /**
     * Program kategori Purchase Order (huruf besar/kecil dan spasi di tepi diabaikan) yang punya No. PO.
     */
    private function purchaseOrderPrograms(): Builder
    {
        return Program::query()
            ->whereRaw('LOWER(TRIM(category)) = ?', ['purchase order'])
            ->whereNotNull('po_sj_number')
            ->whereRaw("TRIM(po_sj_number) != ''");
    }

    /**
     * PT MSI menyimpan "PO 2609000008", CV Top Selular "2609000008": keduanya nomor yang sama.
     */
    private static function normalizePoNumber(string $value): string
    {
        return preg_replace('/^po[\s.:#\/-]*(?=\d)/', '', mb_strtolower(trim($value)));
    }

    /**
     * Bersihkan karakter yang tidak aman untuk nama file (mis. "/" pada nomor PO).
     */
    private function safeFilenamePart(string $value): string
    {
        $clean = trim(preg_replace('/[\\\\\/:*?"<>|]+/', '-', $value) ?? '');

        return $clean !== '' ? $clean : 'PO';
    }

    /**
     * Cocokkan kode gudang tanpa membedakan huruf besar/kecil dan spasi di tepi.
     */
    private function forWarehouse(Builder $query, string $kodeGudang): Builder
    {
        return $query->whereRaw('LOWER(TRIM(kode_gudang)) = ?', [mb_strtolower(trim($kodeGudang))]);
    }

    private function formatSize(int $bytes): string
    {
        return $bytes >= 1048576
            ? round($bytes / 1048576, 1).' MB'
            : round($bytes / 1024, 1).' KB';
    }
}
