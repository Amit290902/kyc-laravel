<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AboutSectionRequest;
use App\Http\Resources\AboutSectionResource;
use App\Models\AboutSection;
use App\Services\AboutSectionService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class AboutSectionController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'section_type' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'title', 'slug', 'section_type', 'sort_order', 'status', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = AboutSection::query();

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('section_type', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            $query->where('status', $status);
        }

        if ($sectionType = $filters['section_type'] ?? null) {
            $query->where('section_type', $sectionType);
        }

        $sortBy = $filters['sort_by'] ?? 'sort_order';
        $sortDir = $filters['sort_dir'] ?? 'asc';
        $query->orderBy($sortBy, $sortDir);

        if ($sortBy !== 'id') {
            $query->orderBy('id', 'desc');
        }

        $sections = $query->paginate($filters['per_page'] ?? 10);

        return AboutSectionResource::collection($sections)->additional(['stats' => [
            'total' => AboutSection::count(),
            'active' => AboutSection::where('status', 'active')->count(),
            'inactive' => AboutSection::where('status', 'inactive')->count(),
        ]]);
    }

    public function store(AboutSectionRequest $request, AboutSectionService $service)
    {
        $aboutSection = $service->save($request->validated());

        return ApiResponse::success(new AboutSectionResource($aboutSection), 'About section created successfully.', 201);
    }

    public function show(AboutSection $about_section)
    {
        return ApiResponse::success(new AboutSectionResource($about_section));
    }

    public function update(AboutSectionRequest $request, AboutSection $about_section, AboutSectionService $service)
    {
        $aboutSection = $service->save($request->validated(), $about_section);

        return ApiResponse::success(new AboutSectionResource($aboutSection), 'About section updated successfully.');
    }

    public function destroy(AboutSection $about_section)
    {
        $about_section->delete();

        return ApiResponse::success(null, 'About section deleted successfully.');
    }

    public function image(AboutSection $about_section)
    {
        abort_unless($about_section->image && Storage::disk('local')->exists($about_section->image), 404);

        return response()->file(Storage::disk('local')->path($about_section->image), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
