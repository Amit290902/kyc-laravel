<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ContactInquiryResource;
use App\Models\ContactInquiry;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ContactInquiryController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['new', 'contacted', 'resolved', 'spam'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'name', 'email', 'phone', 'subject', 'status', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = ContactInquiry::query();

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%")
                    ->orWhere('message', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            $query->where('status', $status);
        }

        $sortBy = $filters['sort_by'] ?? 'id';
        $sortDir = $filters['sort_dir'] ?? 'desc';
        $query->orderBy($sortBy, $sortDir);

        $inquiries = $query->paginate($filters['per_page'] ?? 10);

        return ContactInquiryResource::collection($inquiries)->additional(['stats' => [
            'total' => ContactInquiry::count(),
            'new' => ContactInquiry::where('status', 'new')->count(),
            'contacted' => ContactInquiry::where('status', 'contacted')->count(),
            'resolved' => ContactInquiry::where('status', 'resolved')->count(),
        ]]);
    }

    public function show(ContactInquiry $contact_inquiry)
    {
        return ApiResponse::success(new ContactInquiryResource($contact_inquiry));
    }

    public function update(Request $request, ContactInquiry $contact_inquiry)
    {
        $validated = $request->validate([
            'status' => ['nullable', Rule::in(['new', 'contacted', 'resolved', 'spam'])],
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $contact_inquiry->update($validated);

        return ApiResponse::success(new ContactInquiryResource($contact_inquiry), 'Contact inquiry updated successfully.');
    }

    public function destroy(ContactInquiry $contact_inquiry)
    {
        $contact_inquiry->delete();

        return ApiResponse::success(null, 'Contact inquiry deleted successfully.');
    }
}
