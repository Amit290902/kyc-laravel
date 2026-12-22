<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\LegalPageResource;
use App\Models\LegalPage;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class LegalPageController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['draft', 'published', 'archived', 'active', 'inactive'])],
            'page_type' => ['nullable', 'string', 'max:50'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'title', 'slug', 'page_type', 'version', 'status', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = LegalPage::query();

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            if ($status === 'active') {
                $query->whereIn('status', ['active', 'published']);
            } elseif ($status === 'inactive') {
                $query->whereIn('status', ['inactive', 'draft', 'archived']);
            } else {
                $query->where('status', $status);
            }
        }

        if ($pageType = $filters['page_type'] ?? null) {
            $query->where('page_type', $pageType);
        }

        $sortBy = $filters['sort_by'] ?? 'id';
        $sortDir = $filters['sort_dir'] ?? 'desc';
        $query->orderBy($sortBy, $sortDir);

        $pages = $query->paginate($filters['per_page'] ?? 10);

        return LegalPageResource::collection($pages)->additional(['stats' => [
            'total' => LegalPage::count(),
            'active' => LegalPage::whereIn('status', ['active', 'published'])->count(),
            'inactive' => LegalPage::whereIn('status', ['inactive', 'draft', 'archived'])->count(),
            'published' => LegalPage::where('status', 'published')->count(),
            'draft' => LegalPage::where('status', 'draft')->count(),
        ]]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'page_type' => ['nullable', 'string', 'max:50'],
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:legal_pages,slug'],
            'content' => ['required', 'string'],
            'version' => ['nullable', 'string', 'max:20'],
            'effective_date' => ['nullable', 'date'],
            'status' => ['nullable', Rule::in(['draft', 'published', 'archived', 'active', 'inactive'])],
        ]);

        $validated['slug'] = !empty($validated['slug']) ? Str::slug($validated['slug']) : Str::slug($validated['title']);
        $validated['page_type'] = !empty($validated['page_type']) ? $validated['page_type'] : 'none';
        $validated['status'] = $validated['status'] ?? 'published';
        $validated['version'] = $validated['version'] ?? '1.0';

        $page = LegalPage::create($validated);

        return ApiResponse::success(new LegalPageResource($page), 'Legal page created successfully.', 201);
    }

    public function show(LegalPage $legal_page)
    {
        return ApiResponse::success(new LegalPageResource($legal_page));
    }

    public function update(Request $request, LegalPage $legal_page)
    {
        $validated = $request->validate([
            'page_type' => ['sometimes', 'nullable', 'string', 'max:50'],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('legal_pages', 'slug')->ignore($legal_page->id)],
            'content' => ['sometimes', 'required', 'string'],
            'version' => ['nullable', 'string', 'max:20'],
            'effective_date' => ['nullable', 'date'],
            'status' => ['nullable', Rule::in(['draft', 'published', 'archived', 'active', 'inactive'])],
        ]);

        if (isset($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['slug']);
        }

        $legal_page->update($validated);

        return ApiResponse::success(new LegalPageResource($legal_page), 'Legal page updated successfully.');
    }

    public function destroy(LegalPage $legal_page)
    {
        $legal_page->delete();

        return ApiResponse::success(null, 'Legal page deleted successfully.');
    }
}
