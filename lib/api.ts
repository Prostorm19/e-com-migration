// API client for the Self-Healing Support Supervisor backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface Signal {
    id: string;
    timestamp: string;
    signal_type: string;
    merchant_id?: string;
    migration_stage?: string;
    title?: string;
    description: string;
    severity?: string;
    category?: string;
    metadata?: Record<string, any>;
}

export interface Hypothesis {
    description: string;
    confidence: number;
    evidence: string[];
    affected_patterns?: string[];
    potential_causes: string[];
    uncertainty_notes?: string;
}

export interface ProposedAction {
    action_type: string;
    description: string;
    target?: string;
    parameters?: Record<string, any>;
    expected_impact: string;
}

export interface AgentDecision {
    observations: string[];
    hypothesis: Hypothesis;
    reasoning: string;
    proposed_actions: ProposedAction[];
    risk_level: 'low' | 'medium' | 'high';
    requires_human_approval: boolean;
    explainability_notes: string;
    timestamp: string;
}

export interface SignalStatistics {
    total_signals: number;
    by_type: Record<string, number>;
    by_migration_stage: Record<string, number>;
    unique_merchants: number;
    time_range_hours: number;
    timestamp: string;
}

export interface Incident {
    id: string;
    title: string;
    description: string;
    created_at: string;
    updated_at: string;
    status: string;
    pattern_ids: string[];
    signal_ids: string[];
    resolution?: string;
    resolved_at?: string;
}

export interface KnowledgeEntry {
    id: string;
    title: string;
    issue_pattern: string;
    root_cause: string;
    resolution: string;
    created_at: string;
    tags: string[];
    related_incidents: string[];
    confidence: number;
    times_validated: number;
}

class SupervisorAPI {
    private baseUrl: string;

    constructor(baseUrl: string = API_BASE_URL) {
        this.baseUrl = baseUrl;
    }

    private async request<T>(
        endpoint: string,
        options?: RequestInit
    ): Promise<T> {
        const response = await fetch(`${this.baseUrl}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options?.headers,
            },
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }

        return response.json();
    }

    // Signal endpoints
    async ingestSignals(signals: Signal[]): Promise<any> {
        return this.request('/signals/ingest', {
            method: 'POST',
            body: JSON.stringify({ signals }),
        });
    }

    async getSignalStatistics(hours: number = 24): Promise<SignalStatistics> {
        return this.request(`/signals/statistics?hours=${hours}`);
    }

    async getRecentSignals(params?: {
        hours?: number;
        signal_type?: string;
        merchant_id?: string;
    }): Promise<{ count: number; signals: Signal[] }> {
        const queryParams = new URLSearchParams();
        if (params?.hours) queryParams.append('hours', params.hours.toString());
        if (params?.signal_type) queryParams.append('signal_type', params.signal_type);
        if (params?.merchant_id) queryParams.append('merchant_id', params.merchant_id);

        const query = queryParams.toString();
        return this.request(`/signals/recent${query ? `?${query}` : ''}`);
    }

    // Agent endpoints
    async runAnalysis(params: {
        time_window_hours?: number;
        auto_approve?: boolean;
    }): Promise<AgentDecision> {
        return this.request('/agent/analyze', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }

    async approveActions(actionIndices: number[]): Promise<any> {
        return this.request('/agent/approve-actions', {
            method: 'POST',
            body: JSON.stringify({ action_indices: actionIndices }),
        });
    }

    async getDecisions(limit?: number): Promise<{ count: number; decisions: AgentDecision[] }> {
        const query = limit ? `?limit=${limit}` : '';
        return this.request(`/agent/decisions${query}`);
    }

    // Incident endpoints
    async getOpenIncidents(): Promise<{ count: number; incidents: Incident[] }> {
        return this.request('/incidents/open');
    }

    // Knowledge endpoints
    async searchKnowledge(query: string, tags?: string): Promise<{ count: number; results: KnowledgeEntry[] }> {
        const params = new URLSearchParams({ query });
        if (tags) params.append('tags', tags);
        return this.request(`/knowledge/search?${params.toString()}`);
    }

    // Execution log
    async getExecutionLog(limit?: number): Promise<{ count: number; log_entries: any[] }> {
        const query = limit ? `?limit=${limit}` : '';
        return this.request(`/execution-log${query}`);
    }

    // Health check
    async healthCheck(): Promise<{ status: string; version: string; timestamp: string }> {
        return this.request('/health');
    }
}

export const api = new SupervisorAPI();
