// Live-selling operator API. Mirrors the endpoints in routes/api.php under
// /api/v1/admin/live/* — served by App\Http\Controllers\Admin\LiveSessionController.
import { api } from './client';

export type LivePlatform = 'facebook' | 'tiktok' | 'instagram' | 'youtube' | 'other';
export type LiveStatus = 'scheduled' | 'active' | 'ended';
export type ClaimStatus = 'pending' | 'contacted' | 'reserved' | 'paid' | 'cancelled' | 'expired';

export type LiveSession = {
    id: number;
    title: string;
    platform: LivePlatform;
    platform_label: string;
    external_url: string | null;
    status: LiveStatus;
    started_at: string | null;
    ended_at: string | null;
    comments_count: number;
    claims_count: number;
    fulfilled_claims_count: number;
    notes: string | null;
    created_at: string | null;
};

export type LiveClaim = {
    id: number;
    customer_name: string;
    customer_phone: string | null;
    product_id: number | null;
    product_name: string;
    quantity: number;
    unit_price: number | null;
    line_total: number | null;
    status: ClaimStatus;
    status_label: string;
    match_confidence: number | null;
    order_id: number | null;
    order_number: string | null;
    order_payment_status: string | null;
    claimed_at: string | null;
};

export type LiveComment = {
    id: number;
    author_name: string;
    body: string;
    is_claim: boolean;
    posted_at: string | null;
};

export type SessionDetail = {
    session: LiveSession;
    comments: LiveComment[];
    claims: LiveClaim[];
};

export async function listLiveSessions(): Promise<LiveSession[]> {
    const res = await api.get('/api/v1/admin/live/sessions');
    return res.data?.data ?? [];
}

export async function getLiveSession(id: number): Promise<SessionDetail> {
    const res = await api.get(`/api/v1/admin/live/sessions/${id}`);
    return res.data?.data;
}

export async function createLiveSession(input: {
    title: string;
    platform: LivePlatform;
    external_url?: string;
}): Promise<LiveSession> {
    const res = await api.post('/api/v1/admin/live/sessions', input);
    return res.data?.data;
}

export async function startSession(id: number): Promise<LiveSession> {
    const res = await api.post(`/api/v1/admin/live/sessions/${id}/start`);
    return res.data?.data;
}

export async function endSession(id: number): Promise<LiveSession> {
    const res = await api.post(`/api/v1/admin/live/sessions/${id}/end`);
    return res.data?.data;
}

/**
 * Submit a single claim. The parser on the server pulls product code + quantity
 * out of the `body`; `author_name` is the buyer's name.
 *
 * Example: addClaim(sessionId, { author_name: 'Maria', body: '25' })
 *      or  addClaim(sessionId, { author_name: 'John',  body: 'MINE 26 2pcs' })
 */
export async function addClaim(
    sessionId: number,
    input: { author_name: string; body: string },
): Promise<{
    created: { comments: number; claims: number; duplicates: number; items: LiveClaim[] };
    session: LiveSession;
}> {
    const res = await api.post(`/api/v1/admin/live/sessions/${sessionId}/ingest`, input);
    return res.data?.data;
}

export async function convertClaim(sessionId: number, claimId: number) {
    const res = await api.post(`/api/v1/admin/live/sessions/${sessionId}/claims/${claimId}/convert`);
    return res.data?.data;
}

export async function bulkConvert(sessionId: number): Promise<{ created: number; skipped: number }> {
    const res = await api.post(`/api/v1/admin/live/sessions/${sessionId}/bulk-convert`);
    return res.data?.data;
}
