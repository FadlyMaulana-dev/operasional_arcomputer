<?php

namespace App\Http\Requests;

use App\Models\Pelanggan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Validator;

class PelangganRequest extends FormRequest
{
    public static function phone(?string $value): string
    {
        $digits = str_replace([' ', '-'], '', trim($value ?? ''));

        return preg_replace('/^\+?62(?=8)/', '0', $digits);
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('nama_pelanggan'))) {
            $this->merge(['nama_pelanggan' => Str::squish($this->input('nama_pelanggan'))]);
        }
        if (is_string($this->input('no_hp')) && preg_match('/^\+?[0-9][0-9 -]*$/D', $this->input('no_hp'))) {
            $this->merge(['no_hp' => self::phone($this->input('no_hp'))]);
        }
    }

    public function rules(): array
    {
        return [
            'nama_pelanggan' => [$this->is('api/*') && !$this->isMethod('post') ? 'sometimes' : 'required', 'string', 'min:1', 'max:100'],
            'no_hp' => ['nullable', 'string', 'regex:/^[0-9]{8,15}$/D'],
            'email' => 'nullable|string|email|max:100',
            'alamat' => 'nullable|string',
        ];
    }

    public function messages(): array
    {
        return [
            'nama_pelanggan.required' => 'Nama pelanggan wajib diisi.',
            'no_hp.regex' => 'Nomor HP harus berisi 8–15 digit tanpa huruf. Contoh 081234567899.',
            'email.email' => 'Format email tidak valid.',
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $current = $this->isMethod('post') ? null : Pelanggan::findOrFail($this->route('pelanggan'));
            $data = $validator->getData();
            $phone = self::phone($data['no_hp'] ?? null);
            if (!array_key_exists('no_hp', $data)) {
                $phone = self::phone($current?->no_hp);
            }
            $normalize = fn ($text) => Str::lower(Str::squish($text ?? ''));
            $profile = fn ($row) => array_map($normalize, [$row['nama_pelanggan'], $row['email'] ?? '', $row['alamat'] ?? '']);
            $target = $profile(array_replace($current?->toArray() ?? [], $data));

            foreach (Pelanggan::query()->when($current, fn ($q) => $q->where('id_pelanggan', '<>', $current->getKey()))->cursor() as $other) {
                if ($phone !== self::phone($other->no_hp)) {
                    continue;
                }
                if ($phone !== '') {
                    $validator->errors()->add('no_hp', "Nomor HP sudah terdaftar pada {$other->id_pelanggan}. Gunakan data pelanggan yang ada.");
                    return;
                }
                if ($profile($other->toArray()) === $target) {
                    $validator->errors()->add('nama_pelanggan', "Data pelanggan yang sama sudah terdaftar pada {$other->id_pelanggan}.");
                    return;
                }
            }
        }];
    }
}
