<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProjectRequest;
use App\Http\Resources\ProjectResource;
use App\Models\Project;
use App\Services\ProjectService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'category' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'title', 'client_name', 'category', 'completion_date', 'status', 'sort_order', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = Project::query();

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('client_name', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%")
                    ->orWhere('short_description', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            $query->where('status', $status);
        }

        if ($category = $filters['category'] ?? null) {
            $query->where('category', $category);
        }

        $sortBy = $filters['sort_by'] ?? 'sort_order';
        $sortDir = $filters['sort_dir'] ?? 'asc';
        $query->orderBy($sortBy, $sortDir);

        if ($sortBy !== 'id') {
            $query->orderBy('id', 'desc');
        }

        $projects = $query->paginate($filters['per_page'] ?? 10);

        return ProjectResource::collection($projects)->additional(['stats' => [
            'total' => Project::count(),
            'active' => Project::where('status', 'active')->count(),
            'inactive' => Project::where('status', 'inactive')->count(),
        ]]);
    }

    public function store(ProjectRequest $request, ProjectService $service)
    {
        $project = $service->save($request->validated());

        return ApiResponse::success(new ProjectResource($project), 'Project created successfully.', 201);
    }

    public function show(Project $project)
    {
        return ApiResponse::success(new ProjectResource($project));
    }

    public function update(ProjectRequest $request, Project $project, ProjectService $service)
    {
        $project = $service->save($request->validated(), $project);

        return ApiResponse::success(new ProjectResource($project), 'Project updated successfully.');
    }

    public function destroy(Project $project)
    {
        $project->delete();

        return ApiResponse::success(null, 'Project deleted successfully.');
    }

    public function image(Project $project)
    {
        abort_unless($project->thumbnail && Storage::disk('local')->exists($project->thumbnail), 404);

        return response()->file(Storage::disk('local')->path($project->thumbnail), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
