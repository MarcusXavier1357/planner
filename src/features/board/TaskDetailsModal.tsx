import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import type { Task, ChecklistItem } from '@/shared/types';
import { Trash2, AlertCircle, ArrowDown, ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskDetailsModalProps {
    taskId: string | null;
    open: boolean;
    onClose: () => void;
    onUpdate: () => void;
    /** Se passado, exibido como "Plano: …"; senão o modal resolve via getBucket + getPlan */
    planTitle?: string;
}

export function TaskDetailsModal({ taskId, open, onClose, onUpdate, planTitle: planTitleProp }: TaskDetailsModalProps) {
    const [task, setTask] = useState<Task | null>(null);
    const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
    const [newItemTitle, setNewItemTitle] = useState('');
    const [resolvedPlanTitle, setResolvedPlanTitle] = useState<string | null>(null);

    const loadTaskDetails = useCallback(async (id: string) => {
        if (!window.electron) return;
        const t = await window.electron.getTask(id);
        setTask(t);

        const items = await window.electron.getChecklist(id);
        setChecklist(items as ChecklistItem[]);

        if (planTitleProp !== undefined) {
            setResolvedPlanTitle(planTitleProp ?? null);
            return;
        }
        if (!t) return;
        const bucket = await window.electron.getBucket(t.bucket_id);
        if (!bucket) {
            setResolvedPlanTitle(null);
            return;
        }
        const plan = await window.electron.getPlan(bucket.plan_id);
        setResolvedPlanTitle(plan?.title ?? null);
    }, [planTitleProp]);

    useEffect(() => {
        if (open && taskId) {
            loadTaskDetails(taskId);
        } else {
            setTask(null);
            setChecklist([]);
            setResolvedPlanTitle(null);
        }
    }, [open, taskId, loadTaskDetails]);

    const handleSaveTitle = useCallback(async (newTitle: string) => {
        if (!task) return;
        await window.electron.updateTask(task.id, { title: newTitle });
        setTask(prev => prev ? { ...prev, title: newTitle } : null);
        onUpdate();
    }, [task, onUpdate]);

    const handleSaveDescription = useCallback(async (newDesc: string) => {
        if (!task) return;
        await window.electron.updateTask(task.id, { description: newDesc || undefined });
        setTask(prev => prev ? { ...prev, description: newDesc || undefined } : null);
        onUpdate();
    }, [task, onUpdate]);

    const handlePriorityChange = useCallback(async (newPriority: 'low' | 'medium' | 'high') => {
        if (!task) return;
        await window.electron.updateTask(task.id, { priority: newPriority });
        setTask(prev => prev ? { ...prev, priority: newPriority } : null);
        onUpdate();
    }, [task, onUpdate]);

    const handleDateChange = useCallback(async (date: Date | undefined) => {
        if (!task) return;
        const isoDate = date ? date.toISOString() : undefined;
        await window.electron.updateTask(task.id, { due_date: isoDate });
        setTask(prev => prev ? { ...prev, due_date: isoDate } : null);
        onUpdate();
    }, [task, onUpdate]);

    const handleAddChecklistItem = useCallback(async () => {
        if (!task || !newItemTitle.trim()) return;
        await window.electron.createChecklistItem(task.id, newItemTitle);
        setNewItemTitle('');
        const items = await window.electron.getChecklist(task.id);
        setChecklist(items as ChecklistItem[]);
        onUpdate();
    }, [task, newItemTitle, onUpdate]);

    const handleToggleItem = useCallback(async (itemId: string, completed: boolean) => {
        await window.electron.toggleChecklistItem(itemId, completed);
        setChecklist(prev => prev.map(item => item.id === itemId ? { ...item, completed } : item));
        onUpdate();
    }, [onUpdate]);

    const handleDeleteItem = useCallback(async (itemId: string) => {
        await window.electron.deleteChecklistItem(itemId);
        setChecklist(prev => prev.filter(item => item.id !== itemId));
        onUpdate();
    }, [onUpdate]);

    const handleDeleteTask = useCallback(async () => {
        if (!task) return;
        if (confirm('Tem certeza que deseja excluir esta tarefa?')) {
            await window.electron.deleteTask(task.id);
            onUpdate();
            onClose();
        }
    }, [task, onUpdate, onClose]);

    if (!task) return null;

    return (
        <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-start gap-4">
                        <div className="flex-1 space-y-4">
                            {resolvedPlanTitle != null && (
                                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                    Plano: {resolvedPlanTitle}
                                </p>
                            )}
                            <Input
                                className="text-xl font-bold border-none shadow-none focus-visible:ring-0 px-0 h-auto"
                                value={task.title}
                                onChange={(e) => setTask(prev => prev ? { ...prev, title: e.target.value } : null)}
                                onBlur={(e) => handleSaveTitle(e.target.value)}
                            />
                        </div>
                    </div>
                </DialogHeader>

                <div className="grid gap-6 py-4">
                    <div className="flex flex-col sm:flex-row gap-6">
                        <div className="flex-1">
                            <label className="text-sm font-medium mb-2 block text-muted-foreground uppercase tracking-wider text-[11px]">Data de Vencimento</label>
                            <DatePicker
                                date={task.due_date ? new Date(task.due_date) : undefined}
                                setDate={handleDateChange}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="text-sm font-medium mb-2 block text-muted-foreground uppercase tracking-wider text-[11px]">Prioridade</label>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={task.priority === 'low' ? 'default' : 'outline'}
                                    className={cn(
                                        "flex-1 gap-1 h-9",
                                        task.priority === 'low' && "bg-blue-600 hover:bg-blue-700 text-white"
                                    )}
                                    onClick={() => handlePriorityChange('low')}
                                >
                                    <ArrowDown className="h-3.5 w-3.5" /> Baixa
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={task.priority === 'medium' ? 'default' : 'outline'}
                                    className={cn(
                                        "flex-1 gap-1 h-9",
                                        task.priority === 'medium' && "bg-yellow-600 hover:bg-yellow-700 text-white"
                                    )}
                                    onClick={() => handlePriorityChange('medium')}
                                >
                                    <AlertCircle className="h-3.5 w-3.5" /> Média
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant={task.priority === 'high' ? 'default' : 'outline'}
                                    className={cn(
                                        "flex-1 gap-1 h-9",
                                        task.priority === 'high' && "bg-red-600 hover:bg-red-700 text-white"
                                    )}
                                    onClick={() => handlePriorityChange('high')}
                                >
                                    <ArrowUp className="h-3.5 w-3.5" /> Alta
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider text-[11px]">Descrição</label>
                        <Textarea
                            placeholder="Adicionar descrição..."
                            value={task.description || ''}
                            onChange={(e) => setTask(prev => prev ? { ...prev, description: e.target.value } : null)}
                            onBlur={(e) => handleSaveDescription(e.target.value)}
                            className="min-h-[100px] bg-muted/30 focus-visible:bg-background transition-colors"
                        />
                    </div>

                    <div className="space-y-3">
                        <label className="text-sm font-medium text-muted-foreground">Checklist</label>
                        <div className="space-y-2">
                            {checklist.map(item => (
                                <div key={item.id} className="flex items-center gap-2 group">
                                    <Checkbox
                                        checked={item.completed}
                                        onCheckedChange={(c) => handleToggleItem(item.id, c as boolean)}
                                    />
                                    <span className={cn("flex-1 text-sm", item.completed && "line-through text-muted-foreground")}>
                                        {item.title}
                                    </span>
                                    <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={() => handleDeleteItem(item.id)}>
                                        <Trash2 className="h-3 w-3 text-destructive" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                        <div className="flex items-center gap-2">
                            <Input
                                placeholder="Adicionar item..."
                                value={newItemTitle}
                                onChange={(e) => setNewItemTitle(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem()}
                            />
                            <Button size="sm" onClick={handleAddChecklistItem} disabled={!newItemTitle.trim()}>
                                Adicionar
                            </Button>
                        </div>
                    </div>
                </div>

                <DialogFooter className="sm:justify-between">
                    <Button variant="destructive" size="sm" onClick={handleDeleteTask}>
                        Excluir Tarefa
                    </Button>
                    <Button onClick={onClose}>Fechar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
