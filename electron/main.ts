import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { PlanRepository } from './repositories/PlanRepository';
import { BucketRepository } from './repositories/BucketRepository';
import { TaskRepository } from './repositories/TaskRepository';
import { ChecklistRepository } from './repositories/ChecklistRepository';
import { LabelRepository } from './repositories/LabelRepository';

// Initialize repositories
const planRepo = new PlanRepository();
const bucketRepo = new BucketRepository();
const taskRepo = new TaskRepository();
const checklistRepo = new ChecklistRepository();
const labelRepo = new LabelRepository();

// if (require('electron-squirrel-startup')) {
//    app.quit();
// }

let mainWindow: BrowserWindow | null = null;

const createWindow = () => {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    if (process.env.NODE_ENV === 'development') {
        const url = 'http://localhost:5173';
        if (mainWindow) {
            mainWindow.loadURL(url).catch(() => {
                mainWindow?.loadURL('http://localhost:5174');
            });
            if (process.env.OPEN_DEVTOOLS === 'true') {
                mainWindow.webContents.openDevTools();
            }
        }
    } else if (mainWindow) {
        mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
    }
};

// IPC Handlers
ipcMain.handle('get-plans', () => planRepo.getAll());
ipcMain.handle('create-plan', (_, title, description) => {
    const plan = planRepo.create(title, description);
    bucketRepo.create(plan.id, 'Pendente');
    bucketRepo.create(plan.id, 'Em andamento');
    bucketRepo.create(plan.id, 'Concluído');
    return plan;
});
ipcMain.handle('update-plan', (_, id, title, description) => planRepo.update(id, title, description));
ipcMain.handle('delete-plan', (_, id) => planRepo.delete(id));

ipcMain.handle('get-bucket', (_, id: string) => bucketRepo.getById(id));
ipcMain.handle('get-plan', (_, id: string) => planRepo.getById(id));
ipcMain.handle('get-buckets', (_, planId) => bucketRepo.getByPlanId(planId));
ipcMain.handle('create-bucket', (_, planId, title) => bucketRepo.create(planId, title));
ipcMain.handle('update-bucket', (_, id, title) => bucketRepo.update(id, title));
ipcMain.handle('delete-bucket', (_, id) => bucketRepo.delete(id));
ipcMain.handle('reorder-buckets', (_, bucketOrders) => bucketRepo.reorder(bucketOrders));

ipcMain.handle('get-tasks', (_, bucketId) => taskRepo.getByBucketId(bucketId));
ipcMain.handle('get-task', (_, id) => taskRepo.getById(id));
ipcMain.handle('create-task', (_, bucketId, title, description, priority, due_date) => taskRepo.create(bucketId, title, description, priority, due_date));
ipcMain.handle('update-task', (_, id: string, updates: Record<string, unknown>) => taskRepo.update(id, updates));
ipcMain.handle('delete-task', (_, id) => taskRepo.delete(id));
ipcMain.handle('move-task', (_, taskId, targetBucketId, newOrder) => taskRepo.move(taskId, targetBucketId, newOrder));

// Checklist Handlers
ipcMain.handle('get-checklist', (_, taskId) => checklistRepo.getByTaskId(taskId));
ipcMain.handle('create-checklist-item', (_, taskId, title) => checklistRepo.create(taskId, title));
ipcMain.handle('update-checklist-item', (_, id: string, updates: Record<string, unknown>) => checklistRepo.update(id, updates));
ipcMain.handle('delete-checklist-item', (_, id) => checklistRepo.delete(id));
ipcMain.handle('toggle-checklist-item', (_, id, completed) => checklistRepo.toggle(id, completed));

// Label Handlers
ipcMain.handle('get-labels', (_, planId) => labelRepo.getByPlanId(planId));
ipcMain.handle('create-label', (_, planId, name, color) => labelRepo.create(planId, name, color));
ipcMain.handle('delete-label', (_, id) => labelRepo.delete(id));
ipcMain.handle('get-task-labels', (_, taskId) => labelRepo.getTaskLabels(taskId));
ipcMain.handle('add-task-label', (_, taskId, labelId) => labelRepo.addTaskLabel(taskId, labelId));
ipcMain.handle('remove-task-label', (_, taskId, labelId) => labelRepo.removeTaskLabel(taskId, labelId));

// Login item (iniciar com o Windows)
ipcMain.handle('get-login-item-settings', () => app.getLoginItemSettings());
ipcMain.handle('set-login-item-settings', (_, openAtLogin: boolean) => {
    app.setLoginItemSettings({ openAtLogin });
});

app.on('ready', createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
