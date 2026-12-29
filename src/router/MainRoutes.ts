import { router, useAppState } from '@/lib/app';
import type { AppRoute } from './index';

const isPaymentReturn = (search: URLSearchParams) =>
    search.get('gateway') === 'qpay' ||
    search.has('status') ||
    search.has('newStatus') ||
    search.has('payment') ||
    search.has('ref');

/**
 * After paying the platform fee, QPay returns to /tsp/registration/payment-return with a status.
 * The API works out which invoice it was for, records the payment and names the next screen: the
 * dashboard with a "Payment successful" pop-up, or the Registration page if it is not confirmed.
 */
const finishGatewayPayment = (search: URLSearchParams, clearQuery: () => void) => {
    if (search.get('payment') === 'failed') {
        useAppState.getState().setFlash('error', 'The payment was not completed. You can try again below.');
        router.get('/tsp/registration', {}, { replace: true });
        return;
    }
    if (!isPaymentReturn(search)) {
        // Opened without a payment to confirm (e.g. from history): nothing to wait for.
        router.get('/tsp/registration', {}, { replace: true });
        return;
    }
    router.post('/tsp/registration/fee/qpay/return', Object.fromEntries(search.entries()));
    // So a refresh does not submit the same return again.
    clearQuery();
};

/**
 * Return links issued before the payment-return screen existed (or registered with QPay for the
 * service code) still point at /tsp/registration. They are passed on before the form loads.
 */
const forwardPaymentReturn = (search: URLSearchParams) => {
    if (isPaymentReturn(search)) router.get('/tsp/registration/payment-return', Object.fromEntries(search.entries()), { replace: true });
};

/**
 * Bid payments use their own QPay service code, whose return URL is /investor/bids/qpay-return.
 * The API matches the payment to the investor's bid, then opens it with a confirmation pop-up.
 */
const finishBidPayment = (search: URLSearchParams, clearQuery: () => void) => {
    router.post('/investor/bids/qpay/return', Object.fromEntries(search.entries()));
    clearQuery();
};

// `api: true` loads the page's data from the API path matching the screen address.
const MainRoutes: AppRoute[] = [
    { path: '/settings/profile', page: 'settings/profile', auth: true },
    { path: '/settings/password', page: 'settings/password', auth: true },
    { path: '/settings/appearance', page: 'settings/appearance', auth: true },
    { path: '/notifications', page: 'notifications/index', api: true, auth: true },

    { path: '/offers/:reference', page: 'public/offer', api: true },
    { path: '/investor/bids/qpay-return', page: 'investor/payment-return', auth: true, onArrive: finishBidPayment },
    { path: '/investor/audit-trail', page: 'audit/index', api: true, auth: true },

    { path: '/admin', page: 'admin/dashboard', api: true, auth: true },
    { path: '/admin/onboarding', page: 'admin/onboarding/index', api: true, auth: true },
    { path: '/admin/onboarding/:institution', page: 'admin/onboarding/show', api: true, auth: true },
    { path: '/admin/users', page: 'admin/users/index', api: true, auth: true },
    { path: '/admin/fees', page: 'admin/fees/index', api: true, auth: true },
    { path: '/admin/banks', page: 'admin/banks/index', api: true, auth: true },
    { path: '/admin/settings', page: 'admin/settings', api: true, auth: true },

    { path: '/tsp/registration', page: 'tsp/registration', api: true, auth: true, onArrive: forwardPaymentReturn },
    { path: '/tsp/registration/payment-return', page: 'tsp/payment-return', auth: true, onArrive: finishGatewayPayment },
    { path: '/tsp/registration/fee/:invoice/receipt', page: 'tsp/receipt', api: true, auth: true }
];

export default MainRoutes;
