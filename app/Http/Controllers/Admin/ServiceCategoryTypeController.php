<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ServiceCategoryType;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ServiceCategoryTypeController extends Controller
{
    public function index()
    {
        $types = ServiceCategoryType::query()
            ->withCount('categories')
            ->orderBy('sort_order', 'asc')
            ->get();

        return ApiResponse::success($types);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:service_category_types,slug'],
            'description' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        $type = ServiceCategoryType::create($validated);

        return ApiResponse::success($type, 'Category type created successfully.', 201);
    }

    public function update(Request $request, ServiceCategoryType $service_category_type)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', Rule::unique('service_category_types', 'slug')->ignore($service_category_type->id)],
            'description' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        $service_category_type->update($validated);

        return ApiResponse::success($service_category_type, 'Category type updated successfully.');
    }

    public function destroy(ServiceCategoryType $service_category_type)
    {
        if ($service_category_type->categories()->exists()) {
            return ApiResponse::error('Cannot delete category type with associated categories.', 422);
        }

        $service_category_type->delete();

        return ApiResponse::success(null, 'Category type deleted successfully.');
    }
}
