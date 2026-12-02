import { api } from './client';

export type Order = {
    id: number;
    order_number: string;
    customer_name?: string | null;
    walkin_name?: string | null;
    total: number;
    status: string;
    payment_status?: string;
};

export type OrdersPage = {
    orders: Order[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
};

export async function getOrders(page = 1): Promise<OrdersPage> {
    const res = await api.get('/api/v1/admin/orders', { params: { page, per_page: 50 } });
    const data = res.data.data;
    const orders: Order[] = data.orders.map((order: any) => {
        const amount = Number(order.total);
        return {
            id: order.id,
            order_number: order.order_number,
            customer_name: order.customer?.name ?? null,
            walkin_name: order.walkin_name,
            total: Number.isFinite(amount) ? amount : 0,
            status: order.status,
            payment_status: order.payment_status,
        };
    });

    return {
        orders,
        currentPage: Number(data.pagination.current_page),
        totalPages: Number(data.pagination.total_pages),
        totalItems: Number(data.pagination.total_items),
    };
}
