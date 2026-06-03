// Workspace (multi-business) endpoints. Switching workspaces flips the
// active_company_id on the server side; from then on every admin call is
// scoped to that workspace automatically.
import { api } from './client';

export type Workspace = {
    id: number;
    name: string;
    slug: string;
    tier: string;
    role: 'owner' | 'admin' | 'manager' | 'viewer' | string;
    is_active: boolean;
};

export async function listWorkspaces(): Promise<{ active_company_id: number; workspaces: Workspace[] }> {
    const res = await api.get('/api/v1/admin/workspaces');
    return res.data?.data;
}

export async function switchWorkspace(id: number): Promise<{ active_company_id: number; workspace: Workspace }> {
    const res = await api.post(`/api/v1/admin/workspaces/${id}/switch`);
    return res.data?.data;
}

export async function createWorkspace(input: {
    name: string;
    business_phone?: string;
    business_address?: string;
    switch?: boolean;
}): Promise<{ active_company_id: number; workspace: Workspace }> {
    const res = await api.post('/api/v1/admin/workspaces', input);
    return res.data?.data;
}
