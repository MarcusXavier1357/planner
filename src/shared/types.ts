export interface Plan {
    id: string;
    title: string;
    description?: string;
    created_at: string;
}

export interface Bucket {
    id: string;
    plan_id: string;
    title: string;
    order: number;
}

export interface Task {
    id: string;
    bucket_id: string;
    title: string;
    description?: string;
    status: 'todo' | 'in_progress' | 'done'; // Derived or explicit
    start_date?: string; // ISO date string
    due_date?: string;   // ISO date string
    priority: 'low' | 'medium' | 'high';
    completed: boolean;
    order: number;
}

export interface ChecklistItem {
    id: string;
    task_id: string;
    title: string;
    completed: boolean;
    order: number;
}

export interface Label {
    id: string;
    plan_id: string;
    name: string;
    color: string; // Hex code or tailwind class
}

export interface TaskLabel {
    task_id: string;
    label_id: string;
}
