<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContentType;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ContentTypeController extends Controller
{
    public function index(Request $request)
    {
        $query = ContentType::query()
            ->withCount('contents')
            ->orderBy('sort_order', 'asc')
            ->orderBy('id', 'asc');

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $perPage = (int) $request->query('per_page', 25);
        $types = $query->paginate($perPage);

        return ApiResponse::success([
            'data' => $types->items(),
            'meta' => [
                'current_page' => $types->currentPage(),
                'last_page' => $types->lastPage(),
                'per_page' => $types->perPage(),
                'total' => $types->total(),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:content_types,slug'],
            'description' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        $contentType = ContentType::create($validated);

        return ApiResponse::success($contentType, 'Content type created successfully.', 201);
    }

    public function show(ContentType $content_type)
    {
        $content_type->load(['contents' => fn ($q) => $q->orderBy('sort_order', 'asc')]);

        return ApiResponse::success($content_type);
    }

    public function update(Request $request, ContentType $content_type)
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', Rule::unique('content_types', 'slug')->ignore($content_type->id)],
            'description' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ]);

        if (empty($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['name']);
        }

        $content_type->update($validated);

        return ApiResponse::success($content_type, 'Content type updated successfully.');
    }

    public function destroy(ContentType $content_type)
    {
        // Don't allow deleting core pages (home, about, services, pricing, contact)
        if (in_array($content_type->slug, ['home', 'about', 'services', 'pricing', 'contact'], true)) {
            return ApiResponse::error('Core structural content pages cannot be deleted.', 403);
        }

        $content_type->delete();

        return ApiResponse::success(null, 'Content type deleted successfully.');
    }
}
