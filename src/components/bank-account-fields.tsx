import { Field, TextField } from '@/components/form-field';
import { Input } from '@/components/ui/input';
import { api, ApiError } from '@/lib/app';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';

export interface Bank {
    name: string;
    code: string;
}

interface Directory {
    banks: Bank[];
    /** False when the server cannot look account names up. */
    lookup: boolean;
}

// One request for the whole app; every form shares the answer.
let directory: Promise<Directory> | null = null;

function loadDirectory(onboarding = false): Promise<Directory> {
    // The same list either way; a visitor who is not signed in yet reads it from the onboarding route.
    directory ??= api('GET', onboarding ? 'onboarding/banks' : 'banks')
        .then((result) => ({ banks: (result.data?.banks ?? []) as Bank[], lookup: result.data?.lookup === true }))
        .catch(() => {
            // Not remembered, so the next form tries again.
            directory = null;
            return { banks: [], lookup: false };
        });
    return directory;
}

/** Called after the admin changes the bank list, so the next form fetches it again. */
export function forgetBanks(): void {
    directory = null;
}

export function useBanks(onboarding = false): Directory & { loading: boolean } {
    const [state, setState] = useState<Directory & { loading: boolean }>({ banks: [], lookup: false, loading: true });
    useEffect(() => {
        let active = true;
        void loadDirectory(onboarding).then((d) => active && setState({ ...d, loading: false }));
        return () => {
            active = false;
        };
    }, []);
    return state;
}

type Check = { state: 'idle' | 'checking' | 'verified' | 'failed'; message?: string };

/**
 * Bank, account number and account name for any form. The bank comes from the platform's bank
 * list (Paystack's banks plus the banks FMDQ Admin maintains); once a bank is chosen and 10 digits
 * are typed, the account name is fetched from the bank and locked. A bank without a code (added by
 * the admin) has no lookup, so its account name is typed. If the bank list or the lookup is
 * unavailable, the fields work as plain text.
 *
 * The form keeps storing the bank's name (not its code), as before.
 */
export function BankAccountFields({
    bankName,
    accountNumber,
    accountName,
    onChange,
    errors = {},
    labels = {},
    required,
    className,
    onboarding = false
}: {
    /** Retail onboarding (no signed-in user): the lookup is authorised by the BVN verification token. */
    onboarding?: boolean;
    bankName: string;
    accountNumber: string;
    accountName: string;
    onChange: (patch: { bankName?: string; accountNumber?: string; accountName?: string }) => void;
    errors?: { bankName?: string; accountNumber?: string; accountName?: string };
    labels?: { bankName?: ReactNode; accountNumber?: ReactNode; accountName?: ReactNode };
    required?: boolean;
    /** Applied to each of the three fields, e.g. a grid column span. */
    className?: string;
}) {
    const { banks, lookup, loading } = useBanks(onboarding);
    const bankId = useId();
    const nameId = useId();
    const [check, setCheck] = useState<Check>({ state: 'idle' });

    const bank = banks.find((b) => b.name.toLowerCase() === bankName.trim().toLowerCase());
    const complete = /^\d{10}$/.test(accountNumber);
    // A bank the admin added without a code cannot be looked up.
    const key = bank && bank.code && complete ? `${bank.code}:${accountNumber}` : '';
    const noLookup = !!bank && !bank.code && lookup;

    // Details already saved are left as they are; only a change the user makes is looked up.
    const lastKey = useRef<string | null>(null);
    const latest = useRef(onChange);
    latest.current = onChange;

    useEffect(() => {
        if (loading) return;
        if (lastKey.current === null) {
            lastKey.current = key;
            return;
        }
        if (key === lastKey.current) return;
        lastKey.current = key;

        if (!key || !lookup) {
            setCheck({ state: 'idle' });
            return;
        }

        let active = true;
        setCheck({ state: 'checking' });
        const timer = window.setTimeout(() => {
            const request = onboarding
                ? api('POST', 'onboarding/banks/resolve', {
                      account_number: accountNumber,
                      bank_code: bank!.code,
                      verification: JSON.parse(sessionStorage.getItem('eoffering_retail_verification') ?? '{}').verification
                  })
                : api('GET', `banks/resolve?account_number=${accountNumber}&bank_code=${encodeURIComponent(bank!.code)}`);
            request
                .then((result) => {
                    if (!active) return;
                    latest.current({ accountName: String(result.data?.account_name ?? '') });
                    setCheck({ state: 'verified' });
                })
                .catch((e: ApiError) => {
                    if (!active) return;
                    setCheck({
                        state: 'failed',
                        message: e.errors?.account_number?.[0] ?? e.errors?.bank_code?.[0] ?? e.errors?.verification?.[0] ?? e.message
                    });
                });
        }, 400);

        return () => {
            active = false;
            window.clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, lookup, loading]);

    const selectClass =
        'border-input bg-background focus-visible:ring-ring/50 flex h-10 w-full rounded-md border px-3 py-1 text-base shadow-xs outline-none focus-visible:ring-[3px] aria-invalid:border-rose-400 md:text-sm';
    // A bank saved before the list existed (e.g. "GTBank") stays selectable until it is changed.
    const unlisted = bankName.trim() !== '' && !bank;

    return (
        <>
            {banks.length > 0 ? (
                <Field
                    label={labels.bankName ?? 'Bank Name'}
                    error={errors.bankName}
                    hint={unlisted ? 'This bank is not in the bank list. Select it from the list to check the account name.' : undefined}
                    required={required}
                    className={className}
                    htmlFor={bankId}
                >
                    <select
                        id={bankId}
                        value={bank ? bank.name : bankName}
                        required={required}
                        aria-invalid={!!errors.bankName}
                        onChange={(e) => onChange({ bankName: e.target.value })}
                        className={selectClass}
                    >
                        <option value="">Select bank…</option>
                        {unlisted && <option value={bankName}>{bankName}</option>}
                        {banks.map((b) => (
                            <option key={b.name} value={b.name}>
                                {b.name}
                            </option>
                        ))}
                    </select>
                </Field>
            ) : (
                <TextField
                    label={labels.bankName ?? 'Bank Name'}
                    value={bankName}
                    onChange={(v) => onChange({ bankName: v })}
                    error={errors.bankName}
                    required={required}
                    className={className}
                    disabled={loading}
                    placeholder={loading ? 'Loading banks…' : undefined}
                />
            )}

            <TextField
                label={labels.accountNumber ?? 'Account Number'}
                value={accountNumber}
                onChange={(v) => onChange({ accountNumber: v.replace(/\D/g, '').slice(0, 10) })}
                error={errors.accountNumber ?? (check.state === 'failed' ? check.message : undefined)}
                required={required}
                className={className}
                maxLength={10}
                inputMode="numeric"
                pattern="[0-9]*"
                placeholder="10-digit account number"
            />

            <Field
                label={labels.accountName ?? 'Account Name'}
                error={errors.accountName}
                required={required}
                className={className}
                htmlFor={nameId}
                hint={
                    check.state === 'checking' ? (
                        <span className="inline-flex items-center gap-1">
                            <Loader2 className="size-3 animate-spin" /> Checking the account name…
                        </span>
                    ) : check.state === 'verified' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="size-3" /> Confirmed by the bank.
                        </span>
                    ) : check.state === 'failed' ? (
                        'Enter the account name as it appears at the bank.'
                    ) : noLookup ? (
                        'The account name cannot be checked for this bank. Enter it as it appears at the bank.'
                    ) : undefined
                }
            >
                <Input
                    id={nameId}
                    value={accountName}
                    required={required}
                    aria-invalid={!!errors.accountName}
                    // Locked while the bank's own answer is showing; typed by hand otherwise.
                    readOnly={check.state === 'verified' || check.state === 'checking'}
                    onChange={(e) => onChange({ accountName: e.target.value })}
                />
            </Field>
        </>
    );
}
