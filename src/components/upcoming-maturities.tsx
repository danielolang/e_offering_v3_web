import { DataTable } from '@/components/data-table';
import { Button } from '@/components/ui/button';
import { Link, router } from '@/lib/app';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Download } from 'lucide-react';

export interface MaturityRow {
    id: number;
    reference: string;
    issuer_name: string;
    security_type_label: string;
    /** Date only, e.g. "2026-12-20". */
    maturity_date: string;
    days_to_maturity: number;
    /** Null until the allotment is approved. */
    amount: number | null;
}

export interface MaturityFilters {
    investor?: string | null;
    /** Investor type code, e.g. "pfa". */
    class?: string | null;
}

export interface MaturityOptions {
    investors: string[];
    classes: { value: string; label: string }[];
}

function daysLabel(days: number): string {
    if (days <= 0) return 'Today';
    return days === 1 ? '1 day' : `${days} days`;
}

const selectClass = 'border-input bg-background h-9 max-w-[14rem] rounded-md border px-2 text-sm';

/**
 * Securities maturing in the next 30 days, soonest first, with investor / investor-class
 * filters and Excel/CSV export. Shared by the investor and sponsor dashboards.
 * Filters live in the address (?maturity_investor=&maturity_class=) and are applied by the API,
 * so the export always matches what is on screen.
 */
export function UpcomingMaturitiesTable({
    rows,
    offerHref,
    amountHeader,
    filters = {},
    options = { investors: [], classes: [] },
    dashboardRoute,
    exportRoute,
}: {
    rows: MaturityRow[];
    offerHref: (row: MaturityRow) => string;
    amountHeader: string;
    filters?: MaturityFilters;
    options?: MaturityOptions;
    /** Route name of the dashboard showing the table, e.g. "tsp.dashboard". */
    dashboardRoute: string;
    /** Route name of the export, e.g. "tsp.maturities.export". */
    exportRoute: string;
}) {
    const investor = filters.investor ?? '';
    const investorClass = filters.class ?? '';
    const filtered = investor !== '' || investorClass !== '';

    const apply = (next: { investor?: string; class?: string }) => {
        const merged = { investor, class: investorClass, ...next };
        router.get(
            route(dashboardRoute),
            { maturity_investor: merged.investor || undefined, maturity_class: merged.class || undefined },
            { replace: true },
        );
    };

    const exportHref = (format: 'xlsx' | 'csv') =>
        route(exportRoute, { format, maturity_investor: investor || undefined, maturity_class: investorClass || undefined });

    // A filter that is set stays selectable even if nothing matches it any more.
    const investors = investor && !options.investors.includes(investor) ? [investor, ...options.investors] : options.investors;
    const classes =
        investorClass && !options.classes.some((c) => c.value === investorClass)
            ? [{ value: investorClass, label: investorClass }, ...options.classes]
            : options.classes;

    return (
        <DataTable
            rows={rows}
            rowKey={(m) => m.id}
            emptyTitle={filtered ? 'No maturities match these filters' : 'No upcoming maturities'}
            emptyDescription={filtered ? 'Try another investor or investor class.' : 'Nothing matures in the next 30 days.'}
            toolbar={
                <>
                    {investors.length > 0 && (
                        <select value={investor} onChange={(e) => apply({ investor: e.target.value })} aria-label="Investor" className={selectClass}>
                            <option value="">All investors</option>
                            {investors.map((name) => (
                                <option key={name} value={name}>
                                    {name}
                                </option>
                            ))}
                        </select>
                    )}
                    {classes.length > 0 && (
                        <select
                            value={investorClass}
                            onChange={(e) => apply({ class: e.target.value })}
                            aria-label="Investor class"
                            className={selectClass}
                        >
                            <option value="">All investor classes</option>
                            {classes.map((c) => (
                                <option key={c.value} value={c.value}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    )}
                    {filtered && (
                        <Button variant="ghost" size="sm" onClick={() => apply({ investor: '', class: '' })}>
                            Clear
                        </Button>
                    )}
                    <Button variant="outline" size="sm" asChild>
                        <a href={exportHref('xlsx')}>
                            <Download className="size-4" /> Excel
                        </a>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                        <a href={exportHref('csv')}>
                            <Download className="size-4" /> CSV
                        </a>
                    </Button>
                </>
            }
            columns={[
                {
                    key: 'offer',
                    header: 'Offer',
                    value: (m) => `${m.issuer_name} ${m.reference}`,
                    cell: (m) => (
                        <Link href={offerHref(m)} className="hover:underline">
                            <span className="font-medium">{m.issuer_name}</span>
                            <span className="text-muted-foreground block font-mono text-[11px]">{m.reference}</span>
                        </Link>
                    ),
                },
                { key: 'type', header: 'Type', value: (m) => m.security_type_label, cell: (m) => m.security_type_label },
                {
                    key: 'maturity',
                    header: 'Maturity date',
                    value: (m) => m.maturity_date,
                    cell: (m) => <span className="whitespace-nowrap">{formatDate(m.maturity_date)}</span>,
                },
                {
                    key: 'days',
                    header: 'Matures in',
                    value: (m) => m.days_to_maturity,
                    cell: (m) => (
                        <span
                            className={cn(
                                'whitespace-nowrap',
                                m.days_to_maturity <= 7 && 'font-semibold text-amber-600 dark:text-amber-400',
                            )}
                        >
                            {daysLabel(m.days_to_maturity)}
                        </span>
                    ),
                },
                {
                    key: 'amount',
                    header: amountHeader,
                    align: 'right',
                    value: (m) => m.amount,
                    cell: (m) => (m.amount === null ? '—' : formatMoney(m.amount)),
                },
            ]}
        />
    );
}
