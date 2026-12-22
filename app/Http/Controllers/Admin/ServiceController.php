<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ServiceRequest;
use App\Http\Resources\ServiceResource;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Services\ServiceService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ServiceController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'category_id' => ['nullable', 'string'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'name', 'price', 'sort_order', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = Service::query()->with('category');

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('short_description', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if (isset($filters['category_id']) && $filters['category_id'] !== '') {
            if ($filters['category_id'] === 'none') {
                $query->whereNull('category_id');
            } else {
                $query->where('category_id', (int) $filters['category_id']);
            }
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

        $services = $query->paginate($filters['per_page'] ?? 10);

        return ServiceResource::collection($services)->additional(['stats' => [
            'total' => Service::count(),
            'active' => Service::where('status', 'active')->count(),
            'inactive' => Service::where('status', 'inactive')->count(),
            'categories_count' => ServiceCategory::count(),
        ]]);
    }

    public function store(ServiceRequest $request, ServiceService $service)
    {
        $created = $service->save($request->validated());

        return ApiResponse::success(new ServiceResource($created), 'Service created successfully.', 201);
    }

    public function show(Service $service)
    {
        $service->load('category');

        return ApiResponse::success(new ServiceResource($service));
    }

    public function update(ServiceRequest $request, Service $service, ServiceService $serviceLayer)
    {
        $updated = $serviceLayer->save($request->validated(), $service);

        return ApiResponse::success(new ServiceResource($updated), 'Service updated successfully.');
    }

    public function destroy(Service $service)
    {
        $service->delete();

        return ApiResponse::success(null, 'Service deleted successfully.');
    }

    public function image(Service $service)
    {
        abort_unless($service->image && Storage::disk('local')->exists($service->image), 404);

        return response()->file(Storage::disk('local')->path($service->image), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
