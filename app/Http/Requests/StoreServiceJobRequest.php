<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreServiceJobRequest extends FormRequest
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
                'required',
                'exists:customers,id',
            ],
            'wash_package_id' => [
                'required',
                'exists:wash_packages,id',
            ],
            'washer_staff_id' => [
                'required',
                'exists:washer_staffs,id',
            ],
            'vehicle_plate' => [
                'required',
                'string',
                'min:2',
                'max:20',
            ],
            'vehicle_type' => [
                'required',
                'string',
                'max:50',
            ],
            'booking_time' => [
                'required',
                'date',
                'after:now',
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
                'nullable',
                'in:pending,in_progress,completed,cancelled',
            ],
        ];
    }

    /**
     * Get custom error messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'booking_time.after' => 'The scheduled booking time must be in the future.',
            'washer_staff_id.exists' => 'Selected washer staff member does not exist.',
        ];
    }
}