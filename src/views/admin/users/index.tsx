import { SelectField, TextField } from '@/components/form-field';
import { DecisionDialog } from '@/components/decision-dialog';
import { PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SearchForm } from '@/components/search-form';
import { Page, Section } from '@/components/section';
import { ToneBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime } from '@/lib/format';
import { type Paginated, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@/lib/app';
import { UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface Row {
    id: number;
    name: string;
    email: string;
    type: string;
    access_level: string | null;
    status: string;
    last_login_at: string | null;
    role_label: string;
    institution: string | null;
}

const types = [
    ['', 'All users'],
    ['admin', 'FMDQ Admin'],
    ['csd', 'CSD'],
    ['tsp', 'TSP/RM'],
    ['investor', 'Investors'],
    ['regulator', 'Regulators']
];

interface ChangeRequest {
    id: number;
    action: string;
    target_name: string;
    target_email: string;
    target_role: string | null;
    note: string | null;
    created_at: string;
    requester: string | null;
    can_review: boolean;
}

const actionLabel: Record<string, string> = { create: 'New staff account', disable: 'Disable user', enable: 'Enable user' };

/**
 * FMDQ staff maker-checker: an Inputter adds staff and asks to disable or enable users (with a
 * note); an Authoriser approves or rejects those requests.
 */
export default function UsersIndex({
    users,
    requests,
    filters
}: {
    users: Paginated<Row>;
    requests: ChangeRequest[];
    filters: { type?: string; search?: string };
}) {
    const { auth } = usePage<SharedData>().props;
    const isInputter = auth.user.access_level === 'inputter';
    const isAuthoriser = auth.user.access_level === 'authoriser';
    const [open, setOpen] = useState(false);
    // Staff accounts are raised by an Inputter; any FMDQ Admin can profile a Regulator.
    const form = useForm({
        name: '',
        email: '',
        type: isInputter ? 'admin' : 'regulator',
        access_level: 'inputter',
        regulator_body: '',
        phone: ''
    });
    const isRegulator = form.data.type === 'regulator';

    const submit = (e: FormEvent) => {
        e.preventDefault();
        form.post(route(isRegulator ? 'admin.regulators.store' : 'admin.users.store'), {
            onSuccess: () => (setOpen(false), form.reset())
        });
    };

    return (
        <AppLayout breadcrumbs={[{ title: 'Users', href: route('admin.users.index') }]}>
            <Head title="Users" />
            <Page>
                <PageHeader
                    title="Users"
                    description="Everyone with access to the platform. Add FMDQ staff and Regulator (SEC/CBN) users here; other external users join through onboarding."
                    actions={
                        <Dialog open={open} onOpenChange={setOpen}>
                            <DialogTrigger asChild>
                                <Button>
                                    <UserPlus className="size-4" /> {isInputter ? 'Add User' : 'Add Regulator'}
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <form onSubmit={submit} noValidate className="space-y-4">
                                    <DialogHeader>
                                        <DialogTitle>{isRegulator ? 'Add Regulator User' : 'Add FMDQ Staff User'}</DialogTitle>
                                    </DialogHeader>
                                    <SelectField
                                        label="Role"
                                        required
                                        value={form.data.type}
                                        onChange={(v) => {
                                            form.clearErrors();
                                            form.setData('type', v);
                                        }}
                                        options={[
                                            ...(isInputter
                                                ? [
                                                      { value: 'admin', label: 'FMDQ Admin' },
                                                      { value: 'csd', label: 'CSD/FMDQ Depository' }
                                                  ]
                                                : []),
                                            { value: 'regulator', label: 'Regulator (SEC/CBN)' }
                                        ]}
                                        error={form.errors.type}
                                    />
                                    {isRegulator && (
                                        <SelectField
                                            label="Regulator Institution"
                                            required
                                            placeholder="Select SEC or CBN"
                                            value={form.data.regulator_body}
                                            onChange={(v) => form.setData('regulator_body', v)}
                                            options={[
                                                { value: 'SEC', label: 'Securities and Exchange Commission (SEC)' },
                                                { value: 'CBN', label: 'Central Bank of Nigeria (CBN)' }
                                            ]}
                                            error={form.errors.regulator_body}
                                        />
                                    )}
                                    <TextField
                                        label={isRegulator ? 'Contact Name' : 'Full Name'}
                                        required
                                        value={form.data.name}
                                        onChange={(v) => form.setData('name', v)}
                                        error={form.errors.name}
                                    />
                                    <TextField
                                        label={isRegulator ? 'Email Address' : 'Email'}
                                        type="email"
                                        required
                                        value={form.data.email}
                                        onChange={(v) => form.setData('email', v)}
                                        error={form.errors.email}
                                    />
                                    {isRegulator ? (
                                        <TextField
                                            label="Phone Number"
                                            type="tel"
                                            required
                                            value={form.data.phone}
                                            onChange={(v) => form.setData('phone', v)}
                                            error={form.errors.phone}
                                            hint="The Regulator is emailed a login link to set a password. The link expires."
                                        />
                                    ) : (
                                        <SelectField
                                            label="Access Level"
                                            required
                                            value={form.data.access_level}
                                            onChange={(v) => form.setData('access_level', v)}
                                            options={[
                                                { value: 'inputter', label: 'Inputter: raises requests' },
                                                { value: 'authoriser', label: 'Authoriser: approves requests' }
                                            ]}
                                            error={form.errors.access_level}
                                        />
                                    )}
                                    <DialogFooter>
                                        <Button type="submit" disabled={form.processing}>
                                            {isRegulator ? 'Submit' : 'Submit for Approval'}
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    }
                />
                {requests.length > 0 && (
                    <Section
                        title="Waiting for approval"
                        description="An Authoriser must approve each staff account change raised by an Inputter."
                        flush
                    >
                        <ul className="divide-y">
                            {requests.map((r) => (
                                <li
                                    key={r.id}
                                    className="flex flex-col gap-3 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <p className="font-medium">
                                            {actionLabel[r.action] ?? r.action}: {r.target_name}
                                            {r.target_role && <span className="text-muted-foreground font-normal"> · {r.target_role}</span>}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            {r.target_email} · requested by {r.requester} · {formatDateTime(r.created_at)}
                                        </p>
                                        {r.note && (
                                            <p className="bg-muted/50 mt-2 rounded-md border px-3 py-2 text-xs whitespace-pre-line">
                                                <span className="font-medium">Note: </span>
                                                {r.note}
                                            </p>
                                        )}
                                    </div>
                                    {r.can_review ? (
                                        <div className="flex shrink-0 gap-2">
                                            <DecisionDialog
                                                href={route('admin.user-requests.reject', r.id)}
                                                title="Reject This Change"
                                                trigger="Reject"
                                                triggerVariant="outline"
                                                triggerSize="sm"
                                                reasonField="comment"
                                                reasonRequired
                                                destructive
                                                confirmLabel="Reject"
                                            />
                                            <DecisionDialog
                                                href={route('admin.user-requests.approve', r.id)}
                                                title="Approve This Change"
                                                description={r.note ? <>Inputter's note: {r.note}</> : undefined}
                                                trigger="Approve"
                                                triggerSize="sm"
                                                confirmLabel="Approve"
                                            />
                                        </div>
                                    ) : (
                                        <span className="text-muted-foreground shrink-0 text-xs">
                                            {isAuthoriser ? 'You raised this request' : 'Waiting for an Authoriser'}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}
                <Section flush>
                    <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between">
                        <select
                            value={filters.type ?? ''}
                            onChange={(e) =>
                                router.get(
                                    route('admin.users.index'),
                                    { ...filters, type: e.target.value || undefined },
                                    { preserveState: true }
                                )
                            }
                            aria-label="User type"
                            className="border-input bg-background h-9 rounded-md border px-2 text-sm"
                        >
                            {types.map(([k, v]) => (
                                <option key={k} value={k}>
                                    {v}
                                </option>
                            ))}
                        </select>
                        <SearchForm
                            url={route('admin.users.index')}
                            initial={filters.search ?? ''}
                            extra={{ type: filters.type }}
                            placeholder="Name or email"
                        />
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wide uppercase">
                                <tr>
                                    <th className="px-4 py-2.5">Name</th>
                                    <th className="px-4 py-2.5">Role</th>
                                    <th className="px-4 py-2.5">Institution</th>
                                    <th className="px-4 py-2.5">Last sign-in</th>
                                    <th className="px-4 py-2.5">Status</th>
                                    <th className="px-4 py-2.5" />
                                </tr>
                            </thead>
                            <tbody>
                                {users.data.map((u) => (
                                    <tr key={u.id} className="border-b last:border-0">
                                        <td className="px-4 py-3">
                                            {u.name}
                                            <span className="text-muted-foreground block text-xs">{u.email}</span>
                                        </td>
                                        <td className="px-4 py-3">{u.role_label}</td>
                                        <td className="px-4 py-3">{u.institution ?? '—'}</td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            {u.last_login_at ? formatDateTime(u.last_login_at) : 'Never'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <ToneBadge
                                                tone={u.status === 'active' ? 'success' : u.status === 'pending' ? 'warning' : 'neutral'}
                                            >
                                                {u.status}
                                            </ToneBadge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            {isInputter &&
                                                u.status !== 'pending' &&
                                                u.id !== auth.user.id &&
                                                (u.status === 'disabled' ? (
                                                    <DecisionDialog
                                                        href={route('admin.users.status', u.id)}
                                                        title={`Enable ${u.name}?`}
                                                        description={`${u.name} will be able to sign in again once an Authoriser approves.`}
                                                        trigger="Enable"
                                                        triggerVariant="outline"
                                                        triggerSize="sm"
                                                        reasonField="note"
                                                        reasonLabel="Note for the Authoriser (optional)"
                                                        confirmLabel="Submit for Approval"
                                                    />
                                                ) : (
                                                    <DecisionDialog
                                                        href={route('admin.users.status', u.id)}
                                                        title={`Disable ${u.name}?`}
                                                        description={`Once an Authoriser approves, ${u.name} will be signed out and unable to sign in until enabled again.`}
                                                        trigger="Disable"
                                                        triggerVariant="outline"
                                                        triggerSize="sm"
                                                        reasonField="note"
                                                        reasonLabel="Note for the Authoriser"
                                                        reasonRequired
                                                        destructive
                                                        confirmLabel="Submit for Approval"
                                                    />
                                                ))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <Pagination paginator={users as Paginated<unknown>} />
                </Section>
            </Page>
        </AppLayout>
    );
}
