<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\FaqResource;
use App\Models\Faq;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class FaqController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'order', 'question', 'status', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = Faq::query();

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('question', 'like', "%{$search}%")
                    ->orWhere('answer', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            $query->where('status', $status);
        }

        $sortBy = $filters['sort_by'] ?? 'order';
        $sortDir = $filters['sort_dir'] ?? 'asc';
        $query->orderBy($sortBy, $sortDir);

        if ($sortBy !== 'id') {
            $query->orderBy('id', 'asc');
        }

        $faqs = $query->paginate($filters['per_page'] ?? 10);

        return FaqResource::collection($faqs)->additional(['stats' => [
            'total' => Faq::count(),
            'active' => Faq::where('status', 'active')->count(),
            'inactive' => Faq::where('status', 'inactive')->count(),
        ]]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'question' => ['required', 'string'],
            'answer' => ['required', 'string'],
            'order' => ['nullable', 'integer', 'min:1'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
        ]);

        if (!isset($validated['order']) || $validated['order'] === null) {
            $validated['order'] = (Faq::max('order') ?? 0) + 1;
        }

        if (isset($validated['status'])) {
            $validated['status'] = strtolower(trim((string) $validated['status']));
        } else {
            $validated['status'] = 'active';
        }

        $faq = Faq::create($validated);

        return ApiResponse::success(new FaqResource($faq), 'FAQ created successfully.', 201);
    }

    public function show(Faq $faq)
    {
        return ApiResponse::success(new FaqResource($faq));
    }

    public function update(Request $request, Faq $faq)
    {
        $validated = $request->validate([
            'question' => ['sometimes', 'required', 'string'],
            'answer' => ['sometimes', 'required', 'string'],
            'order' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'status' => ['sometimes', 'nullable', Rule::in(['active', 'inactive'])],
        ]);

        if (isset($validated['status'])) {
            $validated['status'] = strtolower(trim((string) $validated['status']));
        }

        $faq->update($validated);

        return ApiResponse::success(new FaqResource($faq->fresh()), 'FAQ updated successfully.');
    }

    public function destroy(Faq $faq)
    {
        $faq->delete();

        return ApiResponse::success(null, 'FAQ deleted successfully.');
    }
}
