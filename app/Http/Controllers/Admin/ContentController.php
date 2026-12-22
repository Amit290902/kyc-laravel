<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Content;
use App\Models\ContentType;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ContentController extends Controller
{
    public function index(Request $request)
    {
        $query = Content::query()->with('contentType');

        if ($typeId = $request->query('content_type_id')) {
            $query->where('content_type_id', $typeId);
        } elseif ($slug = $request->query('content_type_slug')) {
            $query->whereHas('contentType', fn ($q) => $q->where('slug', $slug));
        }

        if ($section = $request->query('section')) {
            $query->where('section', $section);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('label', 'like', "%{$search}%")
                    ->orWhere('key', 'like', "%{$search}%")
                    ->orWhere('value', 'like', "%{$search}%")
                    ->orWhere('section', 'like', "%{$search}%");
            });
        }

        $query->orderBy('sort_order', 'asc')->orderBy('id', 'asc');

        $contents = $query->get()->map(function ($c) {
            return [
                'id' => $c->id,
                'secure_id' => secure_id($c->id),
                'uuid' => $c->uuid,
                'content_type_id' => $c->content_type_id,
                'content_type_name' => $c->contentType?->name,
                'content_type_slug' => $c->contentType?->slug,
                'section' => $c->section,
                'key' => $c->key,
                'label' => $c->label,
                'type' => $c->type,
                'value' => $c->value,
                'image_path' => $c->image_path,
                'image_url' => $c->image_path ? asset('storage/' . $c->image_path) : null,
                'sort_order' => $c->sort_order,
                'is_protected' => $c->is_protected,
                'status' => $c->status,
                'updated_at' => $c->updated_at->toISOString(),
            ];
        });

        // Group by section for clean UI presentation
        $grouped = [];
        foreach ($contents as $item) {
            $grouped[$item['section']][] = $item;
        }

        return ApiResponse::success([
            'data' => $contents,
            'contents' => $contents,
            'grouped' => $grouped,
            'total' => $contents->count(),
            'stats' => [
                'total' => Content::count(),
                'active' => Content::where('status', 'active')->count(),
                'inactive' => Content::where('status', 'inactive')->count(),
            ],
        ]);
    }

    public function store(Request $request)
    {
        if (empty($request->input('key')) && $request->filled('label')) {
            $baseKey = Str::slug($request->input('label'), '_');
            $baseKey = preg_replace('/[^a-z0-9_]/', '', $baseKey) ?: 'content';
            $candidateKey = $baseKey;
            $count = 1;
            while (Content::where('content_type_id', $request->input('content_type_id'))->where('key', $candidateKey)->exists()) {
                $candidateKey = "{$baseKey}_{$count}";
                $count++;
            }
            $request->merge(['key' => $candidateKey]);
        }

        $validated = $request->validate([
            'content_type_id' => ['required', 'exists:content_types,id'],
            'section' => ['required', 'string', 'max:120'],
            'key' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9_]+$/'],
            'label' => ['required', 'string', 'max:150'],
            'type' => ['required', Rule::in(['text', 'textarea', 'rich_text', 'image', 'url', 'button_text'])],
            'value' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,svg', 'max:5120'],
        ]);

        // Key uniqueness within content type
        $exists = Content::where('content_type_id', $validated['content_type_id'])
            ->where('key', $validated['key'])
            ->exists();

        if ($exists) {
            return ApiResponse::error('A content item with this key already exists for this page.', 422);
        }

        if ($request->hasFile('image')) {
            $validated['image_path'] = $request->file('image')->store('content-images', 'public');
        }

        unset($validated['image']);

        $validated['is_protected'] = false; // Custom added content is not hardcoded system structural
        $content = Content::create($validated);
        $content->load('contentType');

        return ApiResponse::success($content, 'Content item created successfully.', 201);
    }

    public function show(Content $content)
    {
        $content->load('contentType');

        return ApiResponse::success([
            'id' => $content->id,
            'secure_id' => secure_id($content->id),
            'uuid' => $content->uuid,
            'content_type_id' => $content->content_type_id,
            'content_type_name' => $content->contentType?->name,
            'content_type_slug' => $content->contentType?->slug,
            'section' => $content->section,
            'key' => $content->key,
            'label' => $content->label,
            'type' => $content->type,
            'value' => $content->value,
            'image_path' => $content->image_path,
            'image_url' => $content->image_path ? asset('storage/' . $content->image_path) : null,
            'sort_order' => $content->sort_order,
            'is_protected' => $content->is_protected,
            'status' => $content->status,
            'created_at' => $content->created_at?->toISOString(),
            'updated_at' => $content->updated_at?->toISOString(),
        ]);
    }

    public function update(Request $request, Content $content)
    {
        $validated = $request->validate([
            'label' => ['required', 'string', 'max:150'],
            'section' => ['nullable', 'string', 'max:120'],
            'type' => ['nullable', Rule::in(['text', 'textarea', 'rich_text', 'image', 'url', 'button_text'])],
            'value' => ['nullable', 'string'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,svg', 'max:5120'],
            'remove_image' => ['nullable', 'boolean'],
            'key' => ['nullable', 'string', 'max:120', 'regex:/^[a-z0-9_]+$/'],
        ]);

        // CRITICAL PROTECTION RULE:
        // Protected structural keys cannot be altered!
        if ($content->is_protected) {
            unset($validated['key']);
        } elseif (! empty($validated['key'])) {
            $duplicate = Content::where('content_type_id', $content->content_type_id)
                ->where('key', $validated['key'])
                ->where('id', '!=', $content->id)
                ->exists();
            if ($duplicate) {
                return ApiResponse::error('A content item with this key already exists for this page.', 422);
            }
        } else {
            unset($validated['key']);
        }

        unset($validated['content_type_id']);

        if ($request->hasFile('image')) {
            if ($content->image_path && Storage::disk('public')->exists($content->image_path)) {
                Storage::disk('public')->delete($content->image_path);
            }
            $validated['image_path'] = $request->file('image')->store('content-images', 'public');
        } elseif (! empty($validated['remove_image'])) {
            if ($content->image_path && Storage::disk('public')->exists($content->image_path)) {
                Storage::disk('public')->delete($content->image_path);
            }
            $validated['image_path'] = null;
        }

        unset($validated['remove_image']);
        unset($validated['image']);

        $content->update($validated);
        $content->load('contentType');

        return ApiResponse::success($content, 'Content updated successfully.');
    }

    public function destroy(Content $content)
    {
        // CRITICAL PROTECTION RULE:
        // Do not allow deleting structural website content records!
        if ($content->is_protected) {
            return ApiResponse::error('Structural website content records cannot be deleted. You may edit their values or set status to inactive.', 403);
        }

        if ($content->image_path && Storage::disk('public')->exists($content->image_path)) {
            Storage::disk('public')->delete($content->image_path);
        }

        $content->delete();

        return ApiResponse::success(null, 'Content item deleted successfully.');
    }

    public function image(Content $content)
    {
        abort_unless($content->image_path && Storage::disk('public')->exists($content->image_path), 404);

        return response()->file(Storage::disk('public')->path($content->image_path), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
