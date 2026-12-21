import { useState } from 'react';
import type { ComponentProps } from 'react';

type Props = Pick<ComponentProps<'input'>, 'className' | 'placeholder'> & {
    value: string;
    onValue: (value: string) => void;
    supplier?: boolean;
};

export function PhoneInput({
    value,
    onValue,
    supplier = false,
    ...props
}: Props) {
    const [warning, setWarning] = useState(false);
    const valid = (text: string) =>
        (supplier ? /^\+?[0-9 ()-]*$/ : /^\+?[0-9 -]*$/).test(text);
    const legacy = !valid(value);

    return (
        <>
            <input
                {...props}
                type="tel"
                inputMode="tel"
                value={legacy ? '' : value}
                onKeyDown={(event) => {
                    if (
                        !event.altKey &&
                        !event.ctrlKey &&
                        !event.metaKey &&
                        event.key.length === 1 &&
                        !valid(event.key)
                    ) {
                        event.preventDefault();
                        setWarning(true);
                    }
                }}
                onBeforeInput={(event) => {
                    if (event.data && !valid(event.data)) {
                        event.preventDefault();
                        setWarning(true);
                    }
                }}
                onPaste={(event) => {
                    const input = event.currentTarget;
                    const next =
                        input.value.slice(0, input.selectionStart ?? 0) +
                        event.clipboardData.getData('text') +
                        input.value.slice(
                            input.selectionEnd ?? input.value.length,
                        );

                    if (!valid(next)) {
                        event.preventDefault();
                        setWarning(true);
                    }
                }}
                onChange={(event) => {
                    if (!valid(event.target.value)) {
                        event.target.value = legacy ? '' : value;
                        setWarning(true);

                        return;
                    }

                    setWarning(false);
                    onValue(event.target.value);
                }}
            />
            {legacy ? (
                <p role="alert" className="mt-1 text-xs text-red-700">
                    Nomor lama tidak valid. Masukkan ulang nomor yang benar atau{' '}
                    <button
                        type="button"
                        className="underline"
                        onClick={() => onValue('')}
                    >
                        hapus nomor lama
                    </button>
                    .
                </p>
            ) : (
                warning && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                        Input ditolak. Nomor telepon tidak boleh mengandung
                        huruf atau simbol yang tidak sesuai.
                    </p>
                )
            )}
        </>
    );
}
