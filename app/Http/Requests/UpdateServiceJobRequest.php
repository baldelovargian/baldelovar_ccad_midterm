<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateServiceJobRequest extends FormRequest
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
            'customer_id' => [
                'sometimes',
                'required',
                'exists:customers,id',
            ],
            'wash_package_id' => [
                'sometimes',
                'required',
                'exists:wash_packages,id',
            ],
            'washer_staff_id' => [
                'sometimes',
                'required',
                'exists:washer_staffs,id',
            ],
            'vehicle_plate' => [
                'sometimes',
                'required',
                'string',
                'min:2',
                'max:20',
            ],
            'vehicle_type' => [
                'sometimes',
                'required',
                'string',
                'max:50',
            ],
            'booking_time' => [
                'sometimes',
                'required',
                'date',
            ],
            'add_on_service' => [
                'nullable',
                'string',
                'max:255',
            ],
            'add_on_cost' => [
                'nullable',
                'numeric',
                'min:0',
            ],
            'service_status' => [
                'sometimes',
                'required',
                'in:pending,in_progress,completed,cancelled',
            ],
        ];
    }
}