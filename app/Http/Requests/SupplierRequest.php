<?php

namespace App\Http\Requests;

use App\Models\Supplier;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class SupplierRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->nama_supplier)) {
            $this->merge(['nama_supplier' => Str::squish($this->nama_supplier)]);
        }
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $api = $this->is('api/*');

        return [
            'id_supplier' => $creating && !$api ? 'nullable|string|max:25|unique:supplier,id_supplier' : 'exclude',
            'nama_supplier' => [
                'bail', $api && !$creating ? 'sometimes' : 'required', 'string', 'min:1', 'max:100',
                function ($attribute, $value, $fail) use ($creating) {
                    $key = Str::lower($value);
                    $id = $creating ? null : $this->route('supplier');
                    $normalize = fn ($name) => Str::lower(Str::squish($name));
                    // Supplier lama yang sudah kembar tetap dapat memperbarui kontak.
                    if ($id !== null && $normalize(Supplier::findOrFail($id)->nama_supplier) === $key) {
                        return;
                    }
                    $matches = [];
                    foreach (Supplier::select('id_supplier', 'nama_supplier')->orderBy('id_supplier')->cursor() as $row) {
                        if ($normalize($row->nama_supplier) === $key) {
                            $matches[] = $row->id_supplier;
                        }
                    }
                    if ($matches) {
                        $fail('Supplier sudah terdaftar dengan ID '.implode(', ', $matches).'. Data baru tidak disimpan.');
                    }
                },
            ],
            'email' => 'nullable|string|max:254|email',
            'no_hp' => [$api && !$creating ? 'sometimes' : 'required', 'min:7', 'string', 'max:20', 'regex:/^\+?[0-9][0-9 ()-]*$/D'],
            'alamat' => 'nullable|string',
            'is_active' => $api ? 'exclude' : ($creating ? 'nullable|boolean' : 'required|boolean'),
        ];
    }

    public function messages(): array
    {
        return [
            'nama_supplier.required' => 'Nama supplier wajib diisi.',
            'nama_supplier.max' => 'Nama supplier maksimal 100 karakter.',
            'email.email' => 'Format email tidak valid. Contoh: supplier@example.com.',
            'no_hp.required' => 'Nomor kontak supplier wajib diisi.',
            'no_hp.regex' => 'Nomor telepon tidak valid. Contoh: 081234567890.',
            'no_hp.max' => 'Nomor telepon maksimal 20 karakter.',
            'id_supplier.unique' => 'ID supplier sudah digunakan.',
        ];
    }
}
