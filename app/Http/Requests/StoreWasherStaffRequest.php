<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreWasherStaffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'status' => ['sometimes', 'required', 'in:available,busy,off_duty'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Enter the washer staff name before saving.',
            'status.in' => 'Choose a valid staff status.',
        ];
    }
}
