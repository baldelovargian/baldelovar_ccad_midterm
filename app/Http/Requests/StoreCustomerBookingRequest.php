<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreCustomerBookingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'digits:11'],
            'vehicle_category' => ['required', 'in:car,motorcycle'],
            'wash_package_id' => ['required', 'exists:wash_packages,id'],
            'vehicle_plate' => ['required', 'string', 'min:2', 'max:20'],
            'vehicle_type' => ['required', 'string', 'max:50'],
            'location_latitude' => ['nullable', 'required_with:location_longitude', 'numeric', 'between:-90,90'],
            'location_longitude' => ['nullable', 'required_with:location_latitude', 'numeric', 'between:-180,180'],
            'location_address' => ['nullable', 'string', 'max:500'],
            'booking_time' => ['required', 'date', 'after:now'],
        ];
    }
}
