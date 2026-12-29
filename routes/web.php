<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\ProgramController;
use App\Http\Controllers\Api\AdminSettingController;
use App\Http\Controllers\Api\DocumentUploadLogController;
use App\Http\Controllers\Api\MasterDataController;
use App\Http\Controllers\Api\WhmsIntegrationController;
use App\Http\Middleware\EnsureApprovedUser;
use App\Http\Middleware\EnsureWhmsIntegrationToken;

/*
|--------------------------------------------------------------------------
| SCM TaxVault API Routes
|--------------------------------------------------------------------------
*/
Route::prefix('api')->group(function () {
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/send-otp', [AuthController::class, 'sendOtp'])->middleware('throttle:10,1');
    Route::post('/auth/verify-otp', [AuthController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::post('/auth/validate-password', [AuthController::class, 'validatePassword'])->middleware('throttle:10,1');
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/whatsapp/send-otp', [AuthController::class, 'sendOtp'])->middleware('throttle:10,1');
    Route::get('/settings', [AdminSettingController::class, 'getPublicSettings']);

    Route::middleware(EnsureApprovedUser::class)->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::get('/master-data', [MasterDataController::class, 'index']);
        Route::post('/master-data/item', [MasterDataController::class, 'addItem']);
        Route::get('/auth/permissions', [AdminSettingController::class, 'myPermissions']);

        Route::get('/programs/raw-imports', [ProgramController::class, 'rawImports'])->can('import_program');
        Route::get('/programs/raw-imports/{id}/download', [ProgramController::class, 'downloadRawImport'])->can('import_program');
        Route::delete('/programs/raw-imports/{id}', [ProgramController::class, 'deleteRawImport'])->can('admin');
        Route::get('/programs', [ProgramController::class, 'index'])->can('view_programs');
        Route::post('/programs', [ProgramController::class, 'store'])->can('add_program');
        Route::get('/programs/{id}', [ProgramController::class, 'show'])->can('view_programs');
        Route::put('/programs/{id}', [ProgramController::class, 'update']);
        Route::delete('/programs/{id}', [ProgramController::class, 'destroy'])->can('delete_program');
        Route::post('/programs/{id}/documents', [ProgramController::class, 'uploadDocument']);
        Route::get('/programs/{id}/documents/{docId}/file', [ProgramController::class, 'documentFile'])->can('view_programs');
        Route::post('/programs/{id}/documents/{docId}/analyze', [ProgramController::class, 'analyzeDocumentAi'])->can('edit_finance');
        Route::delete('/programs/{id}/documents/{docId}', [ProgramController::class, 'deleteDocument'])->where('docId', '.*');
        Route::post('/programs/import', [ProgramController::class, 'import'])->can('import_program');
        Route::post('/documents/auto-upload', [ProgramController::class, 'autoUploadDocument']);
        Route::get('/document-logs', [DocumentUploadLogController::class, 'index'])->can('view_programs');
        Route::post('/document-logs/{id}/skip', [DocumentUploadLogController::class, 'skip']);

        Route::middleware('can:admin')->group(function () {
            Route::get('/admin/users', [AdminUserController::class, 'index']);
            Route::post('/admin/users', [AdminUserController::class, 'store']);
            Route::put('/admin/users/{id}', [AdminUserController::class, 'update']);
            Route::post('/admin/users/{id}/approve', [AdminUserController::class, 'approve']);
            Route::post('/admin/users/{id}/reject', [AdminUserController::class, 'reject']);
            Route::delete('/admin/users/{id}', [AdminUserController::class, 'destroy']);
            Route::post('/admin/settings', [AdminSettingController::class, 'updateSettings']);
            Route::get('/admin/role-permissions', [AdminSettingController::class, 'getRolePermissions']);
            Route::post('/admin/role-permissions', [AdminSettingController::class, 'updateRolePermissions']);
            Route::post('/master-data', [MasterDataController::class, 'update']);
            Route::post('/master-data/update-item', [MasterDataController::class, 'updateItem']);
            Route::post('/master-data/delete-item', [MasterDataController::class, 'deleteItem']);
            Route::post('/master-data/reset', [MasterDataController::class, 'reset']);
        });
    });

    // 6. Integrasi WHMS (server ke server): Memo/DO dari petugas gudang, dilindungi token
    Route::prefix('integrations/whms')->middleware(EnsureWhmsIntegrationToken::class)->group(function () {
        Route::get('/programs', [WhmsIntegrationController::class, 'programs']);
        Route::post('/documents', [WhmsIntegrationController::class, 'storeDocument']);

        // Khusus menu Purchase Order di WMS: cari No. PO (otomatis dapat supplier) & upload 3 foto ke Memo/DO
        Route::get('/purchase-orders', [WhmsIntegrationController::class, 'purchaseOrders']);
        Route::post('/purchase-orders/documents', [WhmsIntegrationController::class, 'storePurchaseOrderDocuments']);
    });
});

/*
|--------------------------------------------------------------------------
| SPA Catch-All Route (Vue 3 frontend)
|--------------------------------------------------------------------------
*/
Route::get('/{any?}', function () {
    return view('app');
})->where('any', '^(?!api).*$');
