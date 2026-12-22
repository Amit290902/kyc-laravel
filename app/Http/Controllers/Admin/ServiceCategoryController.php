<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ServiceCategoryRequest;
use App\Http\Resources\ServiceCategoryResource;
use App\Models\ServiceCategory;
use App\Services\ServiceCategoryService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ServiceCategoryController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'name', 'slug', 'sort_order', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = ServiceCategory::query()->withCount('services');

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            $query->where('status', $status);
        }

        $sortBy = $filters['sort_by'] ?? 'sort_order';
        $sortDir = $filters['sort_dir'] ?? 'asc';
        $query->orderBy($sortBy, $sortDir);

        if ($sortBy !== 'id') {
            $query->orderBy('id', 'desc');
        }

        $categories = $query->paginate($filters['per_page'] ?? 10);

        return ServiceCategoryResource::collection($categories)->additional(['stats' => [
            'total' => ServiceCategory::count(),
            'active' => ServiceCategory::where('status', 'active')->count(),
            'inactive' => ServiceCategory::where('status', 'inactive')->count(),
        ]]);
    }

    public function store(ServiceCategoryRequest $request, ServiceCategoryService $service)
    {
        $category = $service->save($request->validated());

        return ApiResponse::success(new ServiceCategoryResource($category), 'Service category created successfully.', 201);
    }

    public function show(ServiceCategory $service_category)
    {
        $service_category->loadCount('services');

        return ApiResponse::success(new ServiceCategoryResource($service_category));
    }

    public function update(ServiceCategoryRequest $request, ServiceCategory $service_category, ServiceCategoryService $service)
    {
        $category = $service->save($request->validated(), $service_category);

        return ApiResponse::success(new ServiceCategoryResource($category), 'Service category updated successfully.');
    }

    public function destroy(ServiceCategory $service_category)
    {
        $service_category->delete();

        return ApiResponse::success(null, 'Service category deleted successfully.');
    }

    public function image(ServiceCategory $service_category)
    {
        abort_unless($service_category->image && Storage::disk('local')->exists($service_category->image), 404);

        return response()->file(Storage::disk('local')->path($service_category->image), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
