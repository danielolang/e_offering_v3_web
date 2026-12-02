import { forgetBanks } from '@/components/bank-account-fields';
import { TextField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Page, Section } from '@/components/section';
import { ToneBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm } from '@/lib/app';
import { Plus } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';

interface BankRow {
    id: number;
    name: string;
    code: string | null;
    is_active: boolean;
    /** The code account names are looked up with: its own, else Paystack's for the same name. */
    lookup_code: string | null;
    in_paystack: boolean;
}

interface PaystackBank {
    name: string;
    code: string;
}

type Editing = { mode: 'add' } | { mode: 'edit'; bank: BankRow } | { mode: 'remove'; bank: BankRow } | null;

/**
 * The banks offered wherever bank details are collected: the list from Paystack plus the banks
 * FMDQ maintains here. An FMDQ bank can add one Paystack does not have, give a bank a different
 * code, or (when inactive) take a bank off the list.
 */
export default function BanksIndex({ banks, paystackBanks, lookup }: { banks: BankRow[]; paystackBanks: PaystackBank[]; lookup: boolean }) {
    const [editing, setEditing] = useState<Editing>(null);
    const [search, setSearch] = useState('');

    const hidden = useMemo(() => new Set(banks.filter((b) => !b.is_active).map((b) => b.name.toLowerCase())), [banks]);
    const shown = useMemo(() => {
        const term = search.trim().toLowerCase();
        return term ? paystackBanks.filter((b) => b.name.toLowerCase().includes(term) || b.code.includes(term)) : paystackBanks;
    }, [paystackBanks, search]);

    return (
        <AppLayout breadcrumbs={[{ title: 'Banks', href: route('admin.banks.index') }]}>
            <Head title="Banks" />
            <Page>
                <PageHeader
                    title="Banks"
                    description="The bank list used wherever bank details are entered. It is made up of the banks from the api and the banks you maintain here."
                    actions={
                        <Button onClick={() => setEditing({ mode: 'add' })}>
                            <Plus className="size-4" /> Add Bank
                        </Button>
                    }
                />

                <Section
                    title="Banks maintained by FMDQ"
                    description="Add a bank that the api does not list, or switch a bank off to take it out of the list."
                    flush
                >
                    {banks.length === 0 ? (
                        <p className="text-muted-foreground p-5 text-sm">
                            No banks have been added yet. The list currently holds the banks from the api alone.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wide uppercase">
                                    <tr>
                                        <th className="px-4 py-2.5">Bank</th>
                                        <th className="px-4 py-2.5">Bank code</th>
                                        <th className="px-4 py-2.5">Account name check</th>
                                        <th className="px-4 py-2.5">Status</th>
                                        <th className="px-4 py-2.5" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {banks.map((b) => (
                                        <tr key={b.id} className="border-b last:border-0">
                                            <td className="px-4 py-3">
                                                {b.name}
                                                {b.in_paystack && (
                                                    <span className="text-muted-foreground block text-xs">Also on the api list</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 tabular-nums">
                                                {b.code ||
                                                    (b.lookup_code ? (
                                                        <span className="text-muted-foreground">{b.lookup_code} (api)</span>
                                                    ) : (
                                                        '—'
                                                    ))}
                                            </td>
                                            <td className="px-4 py-3">
                                                {!b.is_active
                                                    ? '—'
                                                    : b.lookup_code && lookup
                                                      ? 'Looked up from the bank'
                                                      : 'Typed by the user'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <ToneBadge tone={b.is_active ? 'success' : 'neutral'}>
                                                    {b.is_active ? 'active' : 'inactive'}
                                                </ToneBadge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setEditing({ mode: 'edit', bank: b })}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setEditing({ mode: 'remove', bank: b })}
                                                    >
                                                        Remove
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Section>

                <Section
                    title={`Banks from the api (${paystackBanks.length})`}
                    description="Supplied by the api and refreshed daily. They cannot be edited here."
                    flush
                >
                    {paystackBanks.length === 0 ? (
                        <p className="text-muted-foreground p-5 text-sm">
                            The api bank list could not be loaded just now. Forms are offering the banks maintained by FMDQ alone.
                        </p>
                    ) : (
                        <>
                            <div className="border-b p-4">
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by bank name or code"
                                    aria-label="Search api banks"
                                    className="max-w-sm"
                                />
                            </div>
                            <div className="max-h-[28rem] overflow-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted text-muted-foreground sticky top-0 text-left text-xs tracking-wide uppercase">
                                        <tr>
                                            <th className="px-4 py-2.5">Bank</th>
                                            <th className="px-4 py-2.5">Bank code</th>
                                            {/* <th className="px-4 py-2.5">Status</th> */}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {shown.map((b) => (
                                            <tr key={b.name} className="border-b last:border-0">
                                                <td className="px-4 py-2.5">{b.name}</td>
                                                <td className="px-4 py-2.5 tabular-nums">{b.code}</td>
                                                {/* <td className="px-4 py-2.5">
                                                    {hidden.has(b.name.toLowerCase()) ? (
                                                        <ToneBadge tone="neutral">switched off by FMDQ</ToneBadge>
                                                    ) : (
                                                        <ToneBadge tone="success">on the list</ToneBadge>
                                                    )}
                                                </td> */}
                                            </tr>
                                        ))}
                                        {shown.length === 0 && (
                                            <tr>
                                                <td colSpan={3} className="text-muted-foreground px-4 py-6 text-center">
                                                    No bank matches “{search}”.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </Section>
            </Page>

            {(editing?.mode === 'add' || editing?.mode === 'edit') && (
                <BankDialog
                    key={editing.mode === 'edit' ? editing.bank.id : 'new'}
                    bank={editing.mode === 'edit' ? editing.bank : null}
                    onClose={() => setEditing(null)}
                />
            )}
            {editing?.mode === 'remove' && <RemoveDialog bank={editing.bank} onClose={() => setEditing(null)} />}
        </AppLayout>
    );
}

function BankDialog({ bank, onClose }: { bank: BankRow | null; onClose: () => void }) {
    const form = useForm({ name: bank?.name ?? '', code: bank?.code ?? '', is_active: bank?.is_active ?? true });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const done = {
            preserveScroll: true,
            onSuccess: () => {
                // Forms opened after this fetch the list again instead of using the copy in memory.
                forgetBanks();
                onClose();
            }
        };
        if (bank) void form.put(route('admin.banks.update', bank.id), done);
        else void form.post(route('admin.banks.store'), done);
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>{bank ? 'Edit Bank' : 'Add Bank'}</DialogTitle>
                        <DialogDescription>The bank appears in the bank list on every form that collects bank details.</DialogDescription>
                    </DialogHeader>
                    <TextField
                        label="Bank Name"
                        required
                        maxLength={100}
                        value={form.data.name}
                        onChange={(v) => form.setData('name', v)}
                        error={form.errors.name}
                    />
                    <TextField
                        label="Bank Code"
                        maxLength={20}
                        value={form.data.code}
                        onChange={(v) => form.setData('code', v.replace(/[^A-Za-z0-9-]/g, ''))}
                        error={form.errors.code}
                        hint="Optional. The bank's code ; account names are looked up with it. Without a code, users type the account name themselves (a bank that is also on the list keeps Api's code)."
                    />
                    <label className="flex items-start gap-3 text-sm">
                        <Checkbox
                            className="mt-0.5"
                            checked={form.data.is_active}
                            onCheckedChange={(checked) => form.setData('is_active', checked === true)}
                        />
                        <span>
                            <span className="font-medium">Active</span>
                            <span className="text-muted-foreground block text-xs">
                                An inactive bank is left out of the bank list, including the bank of the same name.
                            </span>
                        </span>
                    </label>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {bank ? 'Save Changes' : 'Add Bank'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function RemoveDialog({ bank, onClose }: { bank: BankRow; onClose: () => void }) {
    const form = useForm({});

    const submit = (e: FormEvent) => {
        e.preventDefault();
        void form.delete(route('admin.banks.destroy', bank.id), {
            preserveScroll: true,
            onSuccess: () => {
                forgetBanks();
                onClose();
            }
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>Remove {bank.name}?</DialogTitle>
                        <DialogDescription>
                            {bank.in_paystack
                                ? 'This removes your entry alone. The bank stays on the list as  supplies it.'
                                : 'The bank will no longer be offered on forms. Bank details already saved with it are not changed.'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="destructive" disabled={form.processing}>
                            Remove
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
