import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AuthBrandLayout from '@/layouts/auth/auth-brand-layout';
import { Head, router, useForm } from '@/lib/app';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth';
import { ArrowRight, Eye, FileText, LoaderCircle, Scale, ShieldCheck, UserRound, Users } from 'lucide-react';
import { FormEvent, useState } from 'react';

const keyPoints = [
    { icon: UserRound, label: 'What we collect', text: 'Identity, contact, bank and depository details you provide.' },
    { icon: Eye, label: 'Why', text: 'To verify you, manage your access and process offers, allotments and lodgements.' },
    { icon: Users, label: 'Who sees it', text: 'Transaction Sponsors, SEC, CBN, depositories and FMDQ’s service providers.' },
    { icon: Scale, label: 'Your rights', text: 'Ask FMDQ to access, correct or delete your data at any time.' }
];

/**
 * Data Privacy Consent (WRD s8 S/N 1): shown after sign-in until the current notice is accepted.
 * The router and the API keep every module closed until then.
 */
export default function PrivacyConsent() {
    const user = useAuthStore((s) => s.user);
    const version = user?.privacy_notice_version || '1.0';
    const firstName = user?.name?.split(' ')[0];
    const [noticeOpen, setNoticeOpen] = useState(false);

    const { data, setData, post, processing, errors } = useForm({ consent: false as boolean });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/auth/privacy-consent');
    };

    return (
        <AuthBrandLayout
            title="Data Privacy Notice"
            description={`${firstName ? `Welcome, ${firstName}. ` : ''}One step before you continue: review how FMDQ uses your data.`}
        >
            <Head title="Data Privacy Notice" />

            <form onSubmit={submit} className="space-y-4">
                <section className="overflow-hidden rounded-xl border">
                    <div className="bg-muted/40 flex items-center gap-3 border-b px-4 py-3">
                        <span className="bg-gold text-navy flex size-9 shrink-0 items-center justify-center rounded-lg shadow-xs">
                            <ShieldCheck className="size-4.5" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-navy text-sm leading-tight font-semibold dark:text-white">FMDQ e-Offering Data Privacy Notice</p>
                            <p className="text-muted-foreground mt-0.5 text-[11px] whitespace-nowrap">
                                Version {version} · Nigeria Data Protection Act 2023
                            </p>
                        </div>
                    </div>

                    <ul className="divide-y">
                        {keyPoints.map(({ icon: Icon, label, text }) => (
                            <li key={label} className="flex gap-3 px-4 py-2.5">
                                <Icon className="text-navy/70 mt-0.5 size-4 shrink-0 dark:text-gold-light" aria-hidden />
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    <span className="text-foreground font-medium">{label}. </span>
                                    {text}
                                </p>
                            </li>
                        ))}
                    </ul>

                    <button
                        type="button"
                        onClick={() => setNoticeOpen(true)}
                        className="text-navy hover:bg-muted/50 flex w-full items-center justify-center gap-1.5 border-t px-4 py-2.5 text-xs font-semibold transition-colors dark:text-gold-light"
                    >
                        <FileText className="size-3.5" />
                        Read the full Data Privacy Notice
                    </button>
                </section>

                <label
                    htmlFor="privacy-consent"
                    className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3.5 transition-colors',
                        data.consent ? 'border-navy bg-navy/5 dark:border-gold-light dark:bg-gold/10' : 'hover:border-navy/40 border-dashed',
                        errors.consent && 'border-rose-500'
                    )}
                >
                    <Checkbox
                        id="privacy-consent"
                        checked={data.consent}
                        onCheckedChange={(v) => setData('consent', v === true)}
                        aria-invalid={!!errors.consent}
                        className="mt-0.5"
                    />
                    <span className="text-sm leading-snug">
                        I have read and agree to the FMDQ e-Offering Data Privacy Notice (version {version}).
                    </span>
                </label>
                <InputError message={errors.consent} className="-mt-2" />

                <div className="space-y-1.5">
                    <Button type="submit" size="lg" className="w-full" disabled={processing || !data.consent}>
                        {processing ? <LoaderCircle className="size-4 animate-spin" /> : null}
                        Accept & Continue
                        {!processing && <ArrowRight className="size-4" />}
                    </Button>
                    {!data.consent && <p className="text-muted-foreground text-center text-[11px]">Tick the box above to continue.</p>}
                </div>

                <p className="text-muted-foreground border-t pt-3 text-center text-xs">
                    Signed in as <span className="text-foreground font-medium">{user?.email}</span>
                    {' · '}
                    <button type="button" onClick={() => router.post('/auth/logout')} className="hover:text-foreground underline underline-offset-2">
                        Sign out
                    </button>
                </p>
            </form>

            <Dialog open={noticeOpen} onOpenChange={setNoticeOpen}>
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>FMDQ e-Offering Data Privacy Notice</DialogTitle>
                        <DialogDescription>
                            Version {version} · How FMDQ Group PLC and its subsidiaries collect, use and protect your data.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="text-muted-foreground space-y-4 text-sm leading-relaxed">
                        <div>
                            <h3 className="text-foreground mb-1 text-sm font-semibold">What we collect and why</h3>
                            <p>
                                FMDQ Group PLC and its subsidiaries (&ldquo;FMDQ&rdquo;) collect the personal and corporate information you
                                provide (names, contact details, identification and registration numbers, bank and depository account details,
                                and supporting documents) to verify your identity, onboard you to the e-Offering Platform, process
                                subscriptions, allotments and lodgements, and meet regulatory obligations.
                            </p>
                        </div>
                        <div>
                            <h3 className="text-foreground mb-1 text-sm font-semibold">Who we share it with</h3>
                            <p>
                                Your information may be shared with the Transaction Sponsors of offers you participate in, the Securities and
                                Exchange Commission, the Central Bank of Nigeria, FMDQ Depository and other depositories, receiving agents, and
                                service providers acting on FMDQ&apos;s instructions.
                            </p>
                        </div>
                        <div>
                            <h3 className="text-foreground mb-1 text-sm font-semibold">Retention and your rights</h3>
                            <p>
                                Your data is processed in line with the Nigeria Data Protection Act 2023 and retained only as long as required
                                by law and applicable market regulations. You may request access to, correction of, or deletion of your data
                                by contacting FMDQ.
                            </p>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-2">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Close
                            </Button>
                        </DialogClose>
                        <Button
                            type="button"
                            onClick={() => {
                                setData('consent', true);
                                setNoticeOpen(false);
                            }}
                        >
                            I agree
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AuthBrandLayout>
    );
}
