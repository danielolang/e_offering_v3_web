import { DecisionDialog } from '@/components/decision-dialog';
import { SelectField, TextField } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Page, Section } from '@/components/section';
import { ToneBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm, usePage } from '@/lib/app';
import { formatDateTime } from '@/lib/format';
import { check, rules, useLiveValidation } from '@/lib/validation';
import { type SharedData } from '@/types';
import { UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface TeamRow {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    access_level: string | null;
    role_label: string;
    status: string;
    last_login_at: string | null;
}

interface RequestRow {
    id: number;
    action: string;
    target_name: string;
    target_email: string;
    target_role: string | null;
    status: string;
    note: string | null;
    review_comment: string | null;
    requester: string | null;
    created_at: string;
    reviewed_at: string | null;
}

const actionLabel: Record<string, string> = {
    create: 'Add user',
    disable: 'Disable user',
    enable: 'Enable user'
};

const requestTone: Record<string, 'warning' | 'success' | 'danger'> = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
};

const requestStatusLabel: Record<string, string> = {
    pending: 'Pending Approval',
    approved: 'Approved',
    rejected: 'Rejected'
};

/**
 * TSP/RM User Management: Inputters request new Inputters/Authorisers or status changes;
 * FMDQ Admin approves or rejects each request.
 */
export default function TspUsers({ users, requests }: { users: TeamRow[]; requests: RequestRow[] }) {
    const { auth } = usePage<SharedData>().props;
    const isInputter = auth.user.access_level === 'inputter';
    const [open, setOpen] = useState(false);

    const form = useForm({ name: '', email: '', phone: '', access_level: 'inputter' });
    const live = useLiveValidation(
        form.errors as Record<string, string>,
        check({
            name: [form.data.name, rules.required('Enter the full name.'), rules.personName('Name contains invalid characters.'), rules.max(191)],
            email: [form.data.email, rules.required('Enter the email address.'), rules.email(), rules.max(191)],
            phone: [form.data.phone, rules.phone(), rules.max(30)],
            access_level: [form.data.access_level, rules.required('Select an access level.')]
        })
    );

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!live.validateAll()) return;
        form.post(route('tsp.users.store'), {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            }
        });
    };

    const pendingRequestFor = (userId: number) =>
        requests.some((r) => r.status === 'pending' && users.some((u) => u.id === userId && u.email === r.target_email));

    return (
        <AppLayout breadcrumbs={[{ title: 'User Management', href: route('tsp.users.index') }]}>
            <Head title="User Management" />
            <Page>
                <PageHeader
                    title="User Management"
                    description="Authorised Inputters and Authorisers for your institution. New users and status changes require FMDQ Admin approval."
                    actions={
                        isInputter && (
                            <Dialog open={open} onOpenChange={setOpen}>
                                <DialogTrigger asChild>
                                    <Button>
                                        <UserPlus className="size-4" /> Add User
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <form onSubmit={submit} className="space-y-4">
                                        <DialogHeader>
                                            <DialogTitle>Request New Authorised User</DialogTitle>
                                        </DialogHeader>
                                        <TextField
                                            label="Full Name"
                                            required
                                            value={form.data.name}
                                            onChange={(v) => {
                                                form.setData('name', v);
                                                live.touch('name');
                                            }}
                                            onBlur={() => live.touch('name')}
                                            error={live.errors.name}
                                        />
                                        <TextField
                                            label="Email"
                                            type="email"
                                            required
                                            value={form.data.email}
                                            onChange={(v) => {
                                                form.setData('email', v);
                                                live.touch('email');
                                            }}
                                            onBlur={() => live.touch('email')}
                                            error={live.errors.email}
                                        />
                                        <TextField
                                            label="Phone Number"
                                            type="tel"
                                            maxLength={16}
                                            placeholder="e.g. 08012345678"
                                            value={form.data.phone}
                                            onChange={(v) => {
                                                form.setData('phone', v);
                                                live.touch('phone');
                                            }}
                                            onBlur={() => live.touch('phone')}
                                            error={live.errors.phone}
                                        />
                                        <SelectField
                                            label="Access Level"
                                            required
                                            value={form.data.access_level}
                                            onChange={(v) => form.setData('access_level', v)}
                                            options={[
                                                { value: 'inputter', label: 'Inputter: creates offers and initiates requests' },
                                                { value: 'authoriser', label: 'Authoriser: reviews and approves submissions' }
                                            ]}
                                            error={live.errors.access_level}
                                        />
                                        <DialogFooter>
                                            <Button type="submit" disabled={form.processing}>
                                                Submit for FMDQ Approval
                                            </Button>
                                        </DialogFooter>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        )
                    }
                />

                {requests.length > 0 && (
                    <Section
                        title="User Requests"
                        description="Requests submitted to FMDQ Admin for approval."
                        flush
                    >
                        <ul className="divide-y">
                            {requests.map((r) => (
                                <li
                                    key={r.id}
                                    className="flex flex-col gap-2 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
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
                                            <p className="text-muted-foreground mt-1 text-xs">
                                                Note: {r.note}
                                            </p>
                                        )}
                                        {r.review_comment && (
                                            <p className="mt-1 text-xs text-rose-600">
                                                FMDQ Admin: {r.review_comment}
                                            </p>
                                        )}
                                    </div>
                                    <ToneBadge tone={requestTone[r.status] ?? 'neutral'}>
                                        {requestStatusLabel[r.status] ?? r.status}
                                    </ToneBadge>
                                </li>
                            ))}
                        </ul>
                    </Section>
                )}

                <Section title="Team Members" flush>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/60 text-muted-foreground text-left text-xs tracking-wide uppercase">
                                <tr>
                                    <th className="px-4 py-2.5">Name</th>
                                    <th className="px-4 py-2.5">Role</th>
                                    <th className="px-4 py-2.5">Phone</th>
                                    <th className="px-4 py-2.5">Last sign-in</th>
                                    <th className="px-4 py-2.5">Status</th>
                                    <th className="px-4 py-2.5" />
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((u) => (
                                    <tr key={u.id} className="border-b last:border-0">
                                        <td className="px-4 py-3">
                                            {u.name}
                                            <span className="text-muted-foreground block text-xs">{u.email}</span>
                                        </td>
                                        <td className="px-4 py-3">{u.role_label}</td>
                                        <td className="px-4 py-3">{u.phone ?? '—'}</td>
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
                                                !pendingRequestFor(u.id) &&
                                                (u.status === 'disabled' ? (
                                                    <DecisionDialog
                                                        href={route('tsp.users.status', u.id)}
                                                        title={`Enable ${u.name}?`}
                                                        description={`FMDQ Admin will review this request before ${u.name} can sign in again.`}
                                                        trigger="Enable"
                                                        triggerVariant="outline"
                                                        triggerSize="sm"
                                                        reasonField="note"
                                                        reasonLabel="Note for FMDQ Admin (optional)"
                                                        confirmLabel="Submit Request"
                                                    />
                                                ) : (
                                                    <DecisionDialog
                                                        href={route('tsp.users.status', u.id)}
                                                        title={`Disable ${u.name}?`}
                                                        description={`Once FMDQ Admin approves, ${u.name} will be unable to sign in until enabled again.`}
                                                        trigger="Disable"
                                                        triggerVariant="outline"
                                                        triggerSize="sm"
                                                        reasonField="note"
                                                        reasonLabel="Reason for disabling"
                                                        reasonRequired
                                                        destructive
                                                        confirmLabel="Submit Request"
                                                    />
                                                ))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Section>
            </Page>
        </AppLayout>
    );
}
