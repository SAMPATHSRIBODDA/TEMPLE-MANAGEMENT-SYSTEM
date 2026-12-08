import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform } from 'react-native';
import { API_BASE_URL } from '../config/api';

/** Deep link the hosted checkout page sends the devotee back to (scheme from app.json). */
const RETURN_URL = 'tirtha://payment';

export type PaymentPurpose = 'pooja' | 'function' | 'ticket' | 'donation';

export interface CheckoutResult {
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
}

export class PaymentCancelledError extends Error {
  constructor() {
    super('Payment was cancelled.');
    this.name = 'PaymentCancelledError';
  }
}

interface CheckoutOptions {
  /** Rupees. Ignored when an orderId is given. */
  amount?: number;
  purpose: PaymentPurpose;
  /** Use an order the backend already created (e.g. donations). */
  orderId?: string;
  accessToken?: string | null;
  prefill?: { name?: string; phone?: string; email?: string };
}

const parseQuery = (url: string): Record<string, string> => {
  const query = url.split('?')[1] || '';
  return query.split('&').reduce<Record<string, string>>((acc, pair) => {
    const [k, v = ''] = pair.split('=');
    if (k) acc[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
    return acc;
  }, {});
};

/**
 * Pay through Razorpay's hosted checkout in the system browser.
 *
 * Resolves with the order (and payment details when the browser returned them).
 * The booking API then confirms with Razorpay that the order was actually paid,
 * so the result is safe to submit even if the redirect back to the app was lost.
 * Rejects with PaymentCancelledError when the devotee explicitly cancels.
 */
export async function payWithRazorpay({
  amount,
  purpose,
  orderId,
  accessToken,
  prefill = {},
}: CheckoutOptions): Promise<CheckoutResult> {
  let razorpayOrderId = orderId;

  if (!razorpayOrderId) {
    const res = await fetch(`${API_BASE_URL}/payments/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ amount, purpose }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data.orderId) {
      throw new Error(data?.message || 'Could not start the online payment. Please try again.');
    }
    razorpayOrderId = data.orderId as string;
  }

  const params = [
    `orderId=${encodeURIComponent(razorpayOrderId)}`,
    `returnUrl=${encodeURIComponent(RETURN_URL)}`,
    prefill.name ? `name=${encodeURIComponent(prefill.name)}` : '',
    prefill.phone ? `phone=${encodeURIComponent(prefill.phone)}` : '',
    prefill.email ? `email=${encodeURIComponent(prefill.email)}` : '',
  ]
    .filter(Boolean)
    .join('&');

  // Without Expo Router, Android does not close the Custom Tab on the deep link by itself:
  // catch the tirtha://payment link and dismiss the browser (Expo WebBrowser docs).
  let redirectUrl: string | undefined;
  const subscription =
    Platform.OS === 'android'
      ? Linking.addEventListener('url', ({ url }) => {
          if (url.startsWith(RETURN_URL)) {
            redirectUrl = url;
            WebBrowser.dismissBrowser();
          }
        })
      : null;

  let result: WebBrowser.WebBrowserAuthSessionResult;
  try {
    result = await WebBrowser.openAuthSessionAsync(`${API_BASE_URL}/payments/checkout?${params}`, RETURN_URL);
  } finally {
    subscription?.remove();
  }

  const returnedUrl = result.type === 'success' && result.url ? result.url : redirectUrl;
  if (returnedUrl) {
    const q = parseQuery(returnedUrl);
    if (q.status === 'cancelled') throw new PaymentCancelledError();
    return {
      razorpayOrderId,
      razorpayPaymentId: q.payment_id || undefined,
      razorpaySignature: q.signature || undefined,
    };
  }

  // Browser closed without a redirect: the server will check with Razorpay whether it was paid.
  return { razorpayOrderId };
}
