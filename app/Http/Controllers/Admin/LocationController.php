<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\LocationRequest;
use App\Http\Resources\LocationResource;
use App\Models\Location;
use App\Services\LocationService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LocationController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['active', 'inactive'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'name', 'city', 'state', 'country', 'status', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = Location::query();

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhere('state', 'like', "%{$search}%")
                    ->orWhere('country', 'like', "%{$search}%")
                    ->orWhere('pincode', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($status = $filters['status'] ?? null) {
            $query->where('status', $status);
        }

        $sortBy = $filters['sort_by'] ?? 'id';
        $sortDir = $filters['sort_dir'] ?? 'desc';
        $query->orderBy($sortBy, $sortDir);

        if ($sortBy !== 'id') {
            $query->orderBy('id', 'desc');
        }

        $locations = $query->paginate($filters['per_page'] ?? 10);

        return LocationResource::collection($locations)->additional(['stats' => [
            'total' => Location::count(),
            'active' => Location::where('status', 'active')->count(),
            'inactive' => Location::where('status', 'inactive')->count(),
        ]]);
    }

    public function store(LocationRequest $request, LocationService $service)
    {
        $location = $service->save($request->validated());

        return ApiResponse::success(new LocationResource($location), 'Location created successfully.', 201);
    }

    public function show(Location $location)
    {
        return ApiResponse::success(new LocationResource($location));
    }

    public function update(LocationRequest $request, Location $location, LocationService $service)
    {
        $location = $service->save($request->validated(), $location);

        return ApiResponse::success(new LocationResource($location), 'Location updated successfully.');
    }

    public function destroy(Location $location)
    {
        $location->delete();

        return ApiResponse::success(null, 'Location deleted successfully.');
    }
}
