<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Program extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'title',
        'supplier',
        'npwp',
        'category',
        'brand',
        'company_name',
        'kode_gudang',
        'po_sj_number',
        'invoice_no',
        'dpp_amount',
        'ppn_amount',
        'total_amount',
        'payment_status',
        'pph_type',
        'pph_amount',
        'faktur_number',
        'faktur_date',
        'tax_notes',
        'is_verified',
        'due_date',
        'status'
    ];

    protected $casts = [
        'dpp_amount' => 'float',
        'ppn_amount' => 'float',
        'total_amount' => 'float',
        'pph_amount' => 'float',
        'faktur_date' => 'date',
        'is_verified' => 'boolean',
        'due_date' => 'date'
    ];

    public function documents()
    {
        return $this->hasMany(ProgramDocument::class, 'program_id');
    }

    public function requiresTaxInvoice(): bool
    {
        // Terpisah dari ketentuan PPN, karena Rebate tetap memerlukan FP.
        $category = preg_replace('/[\s_-]+/', ' ', self::normalizeKeyPart($this->category));

        return !in_array($category, ['bonus', 'price protection', 'price production'], true);
    }

    private function documentStatus(array $types): string
    {
        $complete = in_array('invoice', $types, true)
            && (in_array('memo', $types, true) || in_array('mou', $types, true))
            && (!$this->requiresTaxInvoice() || in_array('faktur', $types, true) || in_array('faktur_pajak', $types, true));

        return $complete ? 'Lengkap' : 'Perlu Tindakan';
    }

    // Terapkan pengecualian pada arsip lama tanpa menulis ulang data saat dibaca.
    public function getStatusAttribute(?string $value): ?string
    {
        if ($this->relationLoaded('documents') && !$this->requiresTaxInvoice()) {
            return $this->documentStatus($this->documents->pluck('type')->all());
        }

        return $value;
    }

    public function syncDocumentStatus(): void
    {
        // Relasi yang sebelumnya dimuat dapat kedaluwarsa setelah unggah atau hapus.
        $this->unsetRelation('documents');
        $status = $this->documentStatus($this->documents()->pluck('type')->all());
        if ($this->status !== $status) {
            $this->update(['status' => $status]);
        }
    }

    /**
     * Kunci duplikasi arsip: Company + No. PO + Category, tanpa membedakan huruf besar/kecil
     * dan spasi di tepi. Null jika No. PO kosong, karena data tanpa PO tidak bisa dicek duplikasinya.
     */
    public static function duplicateKey(?string $company, ?string $po, ?string $category): ?string
    {
        $po = self::normalizeKeyPart($po);
        if ($po === '') {
            return null;
        }

        return implode("\0", [self::normalizeKeyPart($company), $po, self::normalizeKeyPart($category)]);
    }

    /**
     * Arsip lain yang sudah tersimpan dengan kombinasi Company + No. PO + Category yang sama.
     */
    public static function findDuplicate(?string $company, ?string $po, ?string $category): ?self
    {
        $key = self::duplicateKey($company, $po, $category);

        return $key === null ? null : (self::groupByDuplicateKey([$po])[$key][0] ?? null);
    }

    /**
     * Arsip tersimpan yang No. PO-nya ada di daftar, dikelompokkan per duplicateKey().
     *
     * @param  array<int, string|null>  $poNumbers
     * @return array<string, array<int, self>>
     */
    public static function groupByDuplicateKey(array $poNumbers): array
    {
        $normalized = collect($poNumbers)
            ->map(fn ($po) => self::normalizeKeyPart($po))
            ->reject(fn ($po) => $po === '')
            ->unique()
            ->values();

        $groups = [];
        foreach ($normalized->chunk(500) as $chunk) {
            $matches = static::query()
                ->whereIn(DB::raw('LOWER(TRIM(po_sj_number))'), $chunk->values()->all())
                ->get();

            foreach ($matches as $program) {
                $groups[self::duplicateKey($program->company_name, $program->po_sj_number, $program->category)][] = $program;
            }
        }

        return $groups;
    }

    private static function normalizeKeyPart(?string $value): string
    {
        return mb_strtolower(trim((string) $value));
    }
}
