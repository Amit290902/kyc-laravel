<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\BlogPostResource;
use App\Models\BlogPost;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BlogPostController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', 'string', Rule::in(['active', 'inactive', 'draft', 'published'])],
            'category_id' => ['nullable', 'integer', 'exists:blog_categories,id'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'title', 'slug', 'status', 'published_at', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = BlogPost::query()->with(['category', 'author']);

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('excerpt', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            if ($status === 'active') {
                $query->whereIn('status', ['active', 'published']);
            } elseif ($status === 'inactive') {
                $query->whereIn('status', ['inactive', 'draft']);
            } else {
                $query->where('status', $status);
            }
        }

        if ($categoryId = $filters['category_id'] ?? null) {
            $query->where('category_id', $categoryId);
        }

        $sortBy = $filters['sort_by'] ?? 'id';
        $sortDir = $filters['sort_dir'] ?? 'desc';
        $query->orderBy($sortBy, $sortDir);

        $posts = $query->paginate($filters['per_page'] ?? 10);

        return BlogPostResource::collection($posts)->additional(['stats' => [
            'total' => BlogPost::count(),
            'active' => BlogPost::whereIn('status', ['active', 'published'])->count(),
            'inactive' => BlogPost::whereIn('status', ['inactive', 'draft'])->count(),
        ]]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', 'unique:blog_posts,slug'],
            'category_id' => ['nullable', 'integer', 'exists:blog_categories,id'],
            'excerpt' => ['nullable', 'string', 'max:1000'],
            'content' => ['required', 'string'],
            'featured_image' => ['nullable'],
            'status' => ['nullable', 'string', Rule::in(['active', 'inactive', 'draft', 'published'])],
            'published_at' => ['nullable', 'date'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:1000'],
        ]);

        $validated['slug'] = !empty($validated['slug']) ? Str::slug($validated['slug']) : Str::slug($validated['title']);
        $validated['status'] = $validated['status'] ?? 'active';

        if (($validated['status'] === 'active' || $validated['status'] === 'published') && empty($validated['published_at'])) {
            $validated['published_at'] = now();
        }

        // Handle image upload if a file was provided
        if ($request->hasFile('featured_image')) {
            $request->validate([
                'featured_image' => ['image', 'mimes:jpeg,png,jpg,webp,svg', 'max:2048'],
            ]);
            $path = $request->file('featured_image')->store('blogs', 'public');
            $validated['featured_image'] = $path;
        } elseif (is_string($request->input('featured_image'))) {
            $validated['featured_image'] = $request->input('featured_image');
        }

        // Set author if client/user is authenticated
        if ($request->user('web')) {
            $validated['author_id'] = $request->user('web')->id;
        } else {
            $validated['author_id'] = null;
        }

        $post = BlogPost::create($validated);
        $post->load(['category', 'author']);

        return ApiResponse::success(new BlogPostResource($post), 'Blog post created successfully.', 201);
    }

    private function findPost($id): BlogPost
    {
        $decoded = secure_id_decode((string) $id);
        return BlogPost::where(function ($query) use ($id, $decoded) {
            if ($decoded) {
                $query->where('id', $decoded);
            } elseif (is_numeric($id)) {
                $query->where('id', (int) $id);
            }
            $query->orWhere('uuid', $id)->orWhere('slug', $id);
        })->firstOrFail();
    }

    public function show($id)
    {
        $post = $this->findPost($id);
        $post->load(['category', 'author']);

        return ApiResponse::success(new BlogPostResource($post));
    }

    public function update(Request $request, $id)
    {
        $post = $this->findPost($id);

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('blog_posts', 'slug')->ignore($post->id)],
            'category_id' => ['nullable', 'integer', 'exists:blog_categories,id'],
            'excerpt' => ['nullable', 'string', 'max:1000'],
            'content' => ['sometimes', 'required', 'string'],
            'featured_image' => ['nullable'],
            'remove_image' => ['nullable', 'boolean'],
            'status' => ['nullable', 'string', Rule::in(['active', 'inactive', 'draft', 'published'])],
            'published_at' => ['nullable', 'date'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:1000'],
        ]);

        if (isset($validated['slug'])) {
            $validated['slug'] = Str::slug($validated['slug']);
        }

        if (!empty($validated['remove_image']) && $validated['remove_image']) {
            if ($post->featured_image && !str_starts_with($post->featured_image, 'http')) {
                Storage::disk('public')->delete($post->featured_image);
            }
            $validated['featured_image'] = null;
        } elseif ($request->hasFile('featured_image')) {
            $request->validate([
                'featured_image' => ['image', 'mimes:jpeg,png,jpg,webp,svg', 'max:2048'],
            ]);
            if ($post->featured_image && !str_starts_with($post->featured_image, 'http')) {
                Storage::disk('public')->delete($post->featured_image);
            }
            $path = $request->file('featured_image')->store('blogs', 'public');
            $validated['featured_image'] = $path;
        }

        unset($validated['remove_image']);
        $post->update($validated);
        $post->load(['category', 'author']);

        return ApiResponse::success(new BlogPostResource($post), 'Blog post updated successfully.');
    }

    public function destroy($id)
    {
        $post = $this->findPost($id);

        if ($post->featured_image && !str_starts_with($post->featured_image, 'http')) {
            Storage::disk('public')->delete($post->featured_image);
        }

        $post->delete();

        return ApiResponse::success(null, 'Blog post deleted successfully.');
    }

    public function image($id)
    {
        $post = $this->findPost($id);

        if (empty($post->featured_image)) {
            abort(404, 'No image uploaded for this blog post.');
        }

        if (str_starts_with($post->featured_image, 'http://') || str_starts_with($post->featured_image, 'https://')) {
            return redirect($post->featured_image);
        }

        if (!Storage::disk('public')->exists($post->featured_image)) {
            abort(404, 'Image not found in storage.');
        }

        return response()->file(Storage::disk('public')->path($post->featured_image));
    }
}
