import { Page } from '@/components/section';
import AppLayout from '@/layouts/app-layout';
import { Head } from '@/lib/app';
import { LoaderCircle } from 'lucide-react';

/**
 * Where QPay returns a TSP/RM after paying the platform fee. The route confirms the payment with
 * the API on arrival, which then opens the dashboard (with the "Payment successful" pop-up) or,
 * if the payment is not confirmed yet, the Registration page. Only this screen shows meanwhile:
 * never the Registration form, which would suggest the payment had not gone through.
 */
export default function PlatformFeePaymentReturn() {
    return (
        <AppLayout breadcrumbs={[{ title: 'Registration', href: route('tsp.registration.show') }]}>
            <Head title="Confirming payment" />
            <Page className="mx-auto w-full max-w-xl">
                <div className="bg-card flex flex-col items-center gap-3 rounded-2xl border p-10 text-center shadow-xs" role="status" aria-live="polite">
                    <LoaderCircle className="text-navy dark:text-gold-light size-8 animate-spin" />
                    <h1 className="text-navy text-lg font-semibold dark:text-white">Confirming your payment…</h1>
                    <p className="text-muted-foreground text-sm">
                        This takes a moment. Please don&apos;t close or refresh this page. Your dashboard opens as soon as the payment is
                        recorded.
                    </p>
                </div>
            </Page>
        </AppLayout>
    );
}
