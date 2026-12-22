<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ServiceCategory;
use App\Models\ServicePricing;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ServicePricingController extends Controller
{
    public function index(Request $request)
    {
        $query = ServicePricing::query()->with(['category.categoryType', 'service.category.categoryType']);

        if ($categoryId = $request->query('service_category_id', $request->query('category_id'))) {
            $query->where(function ($q) use ($categoryId) {
                $q->where('service_category_id', $categoryId)
                    ->orWhereHas('service', fn ($sq) => $sq->where('category_id', $categoryId));
            });
        }

        if ($serviceId = $request->query('service_id')) {
            $query->where('service_id', $serviceId);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('duration', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('price_display', 'like', "%{$search}%")
                    ->orWhereHas('category', fn ($cq) => $cq->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('service', fn ($sq) => $sq->where('name', 'like', "%{$search}%"));
            });
        }

        $query->orderBy('sort_order', 'asc')->orderBy('id', 'asc');

        $pricings = $query->paginate((int) $request->query('per_page', 25));

        return ApiResponse::success([
            'data' => $pricings->items(),
            'meta' => [
                'current_page' => $pricings->currentPage(),
                'last_page' => $pricings->lastPage(),
                'per_page' => $pricings->perPage(),
                'total' => $pricings->total(),
            ],
            'stats' => [
                'total' => ServicePricing::count(),
                'active' => ServicePricing::where('status', 'active')->count(),
                'inactive' => ServicePricing::where('status', 'inactive')->count(),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'service_category_id' => ['required', 'exists:service_categories,id'],
            'service_id' => ['nullable', 'exists:services,id'],
            'name' => ['required', 'string', 'max:150'],
            'duration' => ['required', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'min:0'],
            'price_display' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'features' => ['nullable', 'array'],
            'features.*' => ['nullable', 'string'],
            'gst_applicable' => ['sometimes', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ]);

        if (empty($validated['price_display']) && isset($validated['price'])) {
            $gst = !empty($validated['gst_applicable']) ? ' + 18% GST' : '';
            $validated['price_display'] = 'Rs. ' . number_format($validated['price'], 0) . $gst;
        }

        $pricing = ServicePricing::create($validated);

        return ApiResponse::success(
            $pricing->load(['category.categoryType', 'service']),
            'Service pricing plan created successfully.',
            201
        );
    }

    public function show(ServicePricing $service_pricing)
    {
        $service_pricing->load(['category.categoryType', 'service.category.categoryType']);

        return ApiResponse::success($service_pricing);
    }

    public function update(Request $request, ServicePricing $service_pricing)
    {
        $validated = $request->validate([
            'service_category_id' => ['sometimes', 'required', 'exists:service_categories,id'],
            'service_id' => ['nullable', 'exists:services,id'],
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'duration' => ['sometimes', 'required', 'string', 'max:120'],
            'price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'price_display' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'features' => ['nullable', 'array'],
            'features.*' => ['nullable', 'string'],
            'gst_applicable' => ['sometimes', 'boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'status' => ['sometimes', 'required', Rule::in(['active', 'inactive'])],
        ]);

        if (empty($validated['price_display']) && isset($validated['price'])) {
            $gst = !empty($validated['gst_applicable']) ? ' + 18% GST' : '';
            $validated['price_display'] = 'Rs. ' . number_format($validated['price'], 0) . $gst;
        }

        $service_pricing->update($validated);

        return ApiResponse::success(
            $service_pricing->load(['category.categoryType', 'service']),
            'Service pricing plan updated successfully.'
        );
    }

    public function destroy(ServicePricing $service_pricing)
    {
        $service_pricing->delete();

        return ApiResponse::success(null, 'Service pricing plan deleted successfully.');
    }
}

