import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electron', {
    getPlans: () => ipcRenderer.invoke('get-plans'),
    createPlan: (title: string, description?: string) => ipcRenderer.invoke('create-plan', title, description),
    updatePlan: (id: string, title: string, description?: string) => ipcRenderer.invoke('update-plan', id, title, description),
    deletePlan: (id: string) => ipcRenderer.invoke('delete-plan', id),

    getBucket: (id: string) => ipcRenderer.invoke('get-bucket', id),
    getPlan: (id: string) => ipcRenderer.invoke('get-plan', id),
    getBuckets: (planId: string) => ipcRenderer.invoke('get-buckets', planId),
    createBucket: (planId: string, title: string) => ipcRenderer.invoke('create-bucket', planId, title),
    updateBucket: (id: string, title: string) => ipcRenderer.invoke('update-bucket', id, title),
    deleteBucket: (id: string) => ipcRenderer.invoke('delete-bucket', id),
    reorderBuckets: (bucketOrders: { id: string; order: number }[]) => ipcRenderer.invoke('reorder-buckets', bucketOrders),

    getTasks: (bucketId: string) => ipcRenderer.invoke('get-tasks', bucketId),
    getTask: (id: string) => ipcRenderer.invoke('get-task', id),
    createTask: (bucketId: string, title: string, description?: string, priority?: string, due_date?: string) => ipcRenderer.invoke('create-task', bucketId, title, description, priority, due_date),
    updateTask: (id: string, updates: Record<string, unknown>) => ipcRenderer.invoke('update-task', id, updates),
    deleteTask: (id: string) => ipcRenderer.invoke('delete-task', id),
    moveTask: (taskId: string, targetBucketId: string, newOrder: number) => ipcRenderer.invoke('move-task', taskId, targetBucketId, newOrder),

    // Checklist
    getChecklist: (taskId: string) => ipcRenderer.invoke('get-checklist', taskId),
    createChecklistItem: (taskId: string, title: string) => ipcRenderer.invoke('create-checklist-item', taskId, title),
    updateChecklistItem: (id: string, updates: Record<string, unknown>) => ipcRenderer.invoke('update-checklist-item', id, updates),
    deleteChecklistItem: (id: string) => ipcRenderer.invoke('delete-checklist-item', id),
    toggleChecklistItem: (id: string, completed: boolean) => ipcRenderer.invoke('toggle-checklist-item', id, completed),

    // Labels
    getLabels: (planId: string) => ipcRenderer.invoke('get-labels', planId),
    createLabel: (planId: string, name: string, color: string) => ipcRenderer.invoke('create-label', planId, name, color),
    deleteLabel: (id: string) => ipcRenderer.invoke('delete-label', id),
    getTaskLabels: (taskId: string) => ipcRenderer.invoke('get-task-labels', taskId),
    addTaskLabel: (taskId: string, labelId: string) => ipcRenderer.invoke('add-task-label', taskId, labelId),
    removeTaskLabel: (taskId: string, labelId: string) => ipcRenderer.invoke('remove-task-label', taskId, labelId),

    // Login item (iniciar com o Windows)
    getLoginItemSettings: () => ipcRenderer.invoke('get-login-item-settings'),
    setLoginItemSettings: (openAtLogin: boolean) => ipcRenderer.invoke('set-login-item-settings', openAtLogin),
});
