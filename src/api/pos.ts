// POS API wrappers — products, promos, orders, payments.
// All endpoints live under /api/v1/admin/pos/* (Laravel auth:sanctum + company.user).
import { api } from './client';

export type Product = {
    id: number;
    name: string;
    sku?: string | null;
    price: number;
    stock_quantity?: number;
    track_stock?: boolean;
    is_active?: boolean;
    unit?: string | null;
};

export type PaymentMethod = {
    id: number;
    label: string;
    type: string;                // 'cash' | 'gcash' | 'maya' | 'bank' | ...
    qr_image_url?: string | null;
    instructions?: string | null;
    account_name?: string | null;
    account_number?: string | null;
};

export type Promo = {
    id: number;
    code: string;
    name: string;
    discount_type: 'percent' | 'fixed';
    discount_value: number;
    min_subtotal: number | null;
    max_discount: number | null;
    summary: string;
};

export type CreatedOrder = {
    id: number;
    order_number: string;
    total: number;
    subtotal: number;
    discount_amount: number;
    amount_paid: number;
    payment_status: 'unpaid' | 'partial' | 'paid' | 'overpaid';
};

/** Fetches the product catalog used by the POS tile grid. */
export async function listProducts(): Promise<Product[]> {
    const products: Product[] = [];
    let page = 1;
    let lastPage = 1;
    do {
        const res = await api.get('/api/v1/admin/products', {
            params: { per_page: 100, page, status: 'active', sort: 'name', dir: 'asc' },
        });
        const body = res.data?.data;
        const rows = Array.isArray(body) ? body : (body?.products ?? body?.data ?? []);
        products.push(...rows.filter((p: Product) => p.is_active !== false));
        lastPage = Number(body?.pagination?.total_pages ?? 1);
        page += 1;
    } while (page <= lastPage);
    return products;
}

/** Bootstrap call — products, payment methods, profile. We use it for payment methods. */
export async function bootstrapPos(): Promise<{
    products: Product[];
    payment_methods: PaymentMethod[];
}> {
    const res = await api.get('/api/v1/admin/pos/bootstrap');
    return res.data?.data;
}

export async function lookupPromo(code: string, subtotal: number): Promise<{ promo: Promo; discount: number }> {
    const res = await api.post('/api/v1/admin/pos/promos/lookup', { code, subtotal });
    return res.data?.data;
}

export type CreateOrderInput = {
    items: { product_id: number; quantity: number; unit_price: number }[];
    walkin_name?: string;
    walkin_phone?: string;
    promo_code?: string;
    notes?: string;
};

export async function createPosOrder(input: CreateOrderInput, retryKey?: string): Promise<CreatedOrder> {
    const res = await api.post('/api/v1/admin/pos/orders', input, { headers: retryKey ? { 'Idempotency-Key': retryKey } : {} });
    return res.data?.data;
}

export type RecordPaymentInput = {
    amount: number;
    payment_method_id?: number;
    method?: string;        // free-text fallback when no payment_method_id (e.g. "Cash")
    reference?: string;
    notes?: string;
};

export async function recordPayment(orderId: number, input: RecordPaymentInput, retryKey?: string) {
    const res = await api.post(`/api/v1/admin/pos/orders/${orderId}/payments`, input, { headers: retryKey ? { 'Idempotency-Key': retryKey } : {} });
    return res.data;
}

export async function cancelPosOrder(orderId: number): Promise<void> {
    await api.post(`/api/v1/admin/pos/orders/${orderId}/cancel`);
}

export function checkoutRetryKey(): string {
    return `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

// Kept by POSScreen when the payment overlay is closed and reopened.
export type CheckoutAttempt = {
    key: string;
    input?: CreateOrderInput;
    order?: CreatedOrder;
    paymentKey?: string;
    paymentInput?: RecordPaymentInput;
};
