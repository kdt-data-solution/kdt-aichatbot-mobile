import { api } from './client';

export type DashboardStats = {
    conversations?: { active?: number; today?: number; total?: number };
    orders?: { total?: number; pending?: number; completed?: number; revenue_formatted?: string };
    payments?: { pending?: number; total?: number; verified?: number };
    knowledge_base?: { active_entries?: number; categories?: number; total_tokens?: number };
    api_usage?: {
        total_cost?: number;
        claude?: { cost?: number };
        deepgram?: { cost?: number };
        elevenlabs?: { cost?: number };
    };
};

export async function getDashboardStats(): Promise<DashboardStats> {
    const res = await api.get('/api/v1/admin/dashboard/stats');
    return res.data.data ?? {};
}
