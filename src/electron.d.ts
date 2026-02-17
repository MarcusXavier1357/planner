import { Plan, Bucket, Task } from './shared/types';

export interface ElectronAPI {
    getPlans: () => Promise<Plan[]>;
    createPlan: (title: string, description?: string) => Promise<Plan>;
    updatePlan: (id: string, title: string, description?: string) => Promise<void>;
    deletePlan: (id: string) => Promise<void>;

    getBucket: (id: string) => Promise<Bucket | undefined>;
    getPlan: (id: string) => Promise<Plan | undefined>;
    getBuckets: (planId: string) => Promise<Bucket[]>;
    createBucket: (planId: string, title: string) => Promise<Bucket>;
    updateBucket: (id: string, title: string) => Promise<void>;
    deleteBucket: (id: string) => Promise<void>;
    reorderBuckets: (bucketOrders: { id: string; order: number }[]) => Promise<void>;

    getTasks: (bucketId: string) => Promise<Task[]>;
    getTask: (id: string) => Promise<Task>;
    createTask: (bucketId: string, title: string, description?: string, priority?: 'low' | 'medium' | 'high', due_date?: string) => Promise<Task>;
    updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
    deleteTask: (id: string) => Promise<void>;
    moveTask: (taskId: string, targetBucketId: string, newOrder: number) => Promise<void>;

    // Checklist
    getChecklist: (taskId: string) => Promise<unknown[]>;
    createChecklistItem: (taskId: string, title: string) => Promise<unknown>;
    updateChecklistItem: (id: string, updates: Record<string, unknown>) => Promise<void>;
    deleteChecklistItem: (id: string) => Promise<void>;
    toggleChecklistItem: (id: string, completed: boolean) => Promise<void>;

    // Labels
    getLabels: (planId: string) => Promise<unknown[]>;
    createLabel: (planId: string, name: string, color: string) => Promise<unknown>;
    deleteLabel: (id: string) => Promise<void>;
    getTaskLabels: (taskId: string) => Promise<unknown[]>;
    addTaskLabel: (taskId: string, labelId: string) => Promise<void>;
    removeTaskLabel: (taskId: string, labelId: string) => Promise<void>;

    // Login item (iniciar com o Windows)
    getLoginItemSettings: () => Promise<{ openAtLogin: boolean }>;
    setLoginItemSettings: (openAtLogin: boolean) => Promise<void>;
}

declare global {
    interface Window {
        electron: ElectronAPI;
    }
}
