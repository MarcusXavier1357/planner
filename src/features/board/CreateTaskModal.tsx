import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/ui/date-picker';
import { cn } from '@/lib/utils';
import { AlertCircle, ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { Plan } from '@/shared/types';

export type CreateTaskOnCreate = (
    title: string,
    description?: string,
    priority?: 'low' | 'medium' | 'high',
    dueDate?: Date,
    checklistItems?: string[],
    bucketId?: string
) => Promise<void>;

interface CreateTaskModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreate: CreateTaskOnCreate;
    /** Modo Geral: exibe seletor de plano e resolve bucket por targetBucketTitle */
    mode?: 'plan' | 'general';
    plans?: Plan[];
    targetBucketTitle?: string;
}

export function CreateTaskModal({ open, onOpenChange, onCreate, mode = 'plan', plans = [], targetBucketTitle }: CreateTaskModalProps) {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
    const [dueDate, setDueDate] = useState<Date | undefined>(undefined);
    const [checklistItems, setChecklistItems] = useState<string[]>([]);
    const [newChecklistItem, setNewChecklistItem] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedPlanId, setSelectedPlanId] = useState<string>('');
    const [resolvedBucketId, setResolvedBucketId] = useState<string | null>(null);

    useEffect(() => {
        if (mode !== 'general' || !selectedPlanId || !targetBucketTitle || !window.electron) {
            setResolvedBucketId(null);
            return;
        }
        let cancelled = false;
        window.electron.getBuckets(selectedPlanId).then((buckets) => {
            if (cancelled) return;
            const bucket = buckets.find((b) => b.title === targetBucketTitle);
            setResolvedBucketId(bucket?.id ?? null);
        });
        return () => { cancelled = true; };
    }, [mode, selectedPlanId, targetBucketTitle]);

    useEffect(() => {
        if (!open) {
            setSelectedPlanId('');
            setResolvedBucketId(null);
        }
    }, [open]);

    const handleAddChecklistItem = () => {
        if (!newChecklistItem.trim()) return;
        setChecklistItems(prev => [...prev, newChecklistItem.trim()]);
        setNewChecklistItem('');
    };

    const handleRemoveChecklistItem = (index: number) => {
        setChecklistItems(prev => prev.filter((_, i) => i !== index));
    };

    const canSubmit =
        title.trim() &&
        (mode === 'plan' || (mode === 'general' && resolvedBucketId));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canSubmit) return;

        setIsSubmitting(true);
        try {
            await onCreate(
                title,
                description,
                priority,
                dueDate,
                checklistItems.length > 0 ? checklistItems : undefined,
                mode === 'general' ? resolvedBucketId ?? undefined : undefined
            );
            setTitle('');
            setDescription('');
            setPriority('medium');
            setDueDate(undefined);
            setChecklistItems([]);
            setSelectedPlanId('');
            setResolvedBucketId(null);
            onOpenChange(false);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Nova Tarefa</DialogTitle>
                        <DialogDescription>
                            Adicione detalhes para organizar melhor o trabalho.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-6 py-4">
                        {mode === 'general' && (
                            <div className="grid gap-2">
                                <Label htmlFor="task-plan">Plano</Label>
                                <select
                                    id="task-plan"
                                    value={selectedPlanId}
                                    onChange={(e) => setSelectedPlanId(e.target.value)}
                                    className={cn(
                                        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm",
                                        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                    )}
                                >
                                    <option value="">Selecione o plano</option>
                                    {plans.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.title}
                                        </option>
                                    ))}
                                </select>
                                {targetBucketTitle && (
                                    <p className="text-xs text-muted-foreground">
                                        A tarefa será criada em &quot;{targetBucketTitle}&quot; no plano escolhido.
                                    </p>
                                )}
                            </div>
                        )}
                        <div className="grid gap-2">
                            <Label htmlFor="task-title">Título</Label>
                            <Input
                                id="task-title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="O que precisa ser feito?"
                                className="text-lg font-medium"
                                autoFocus
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label className="text-muted-foreground uppercase tracking-wider text-[11px]">Data de Vencimento</Label>
                                <DatePicker
                                    date={dueDate}
                                    setDate={setDueDate}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label className="text-muted-foreground uppercase tracking-wider text-[11px]">Prioridade</Label>
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant={priority === 'low' ? 'default' : 'outline'}
                                        size="sm"
                                        className={cn(
                                            "flex-1 gap-1 h-9",
                                            priority === 'low' && "bg-blue-600 hover:bg-blue-700 text-white"
                                        )}
                                        onClick={() => setPriority('low')}
                                    >
                                        <ArrowDown className="h-3.5 w-3.5" /> Baixa
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={priority === 'medium' ? 'default' : 'outline'}
                                        size="sm"
                                        className={cn(
                                            "flex-1 gap-1 h-9",
                                            priority === 'medium' && "bg-yellow-600 hover:bg-yellow-700 text-white"
                                        )}
                                        onClick={() => setPriority('medium')}
                                    >
                                        <AlertCircle className="h-3.5 w-3.5" /> Média
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={priority === 'high' ? 'default' : 'outline'}
                                        size="sm"
                                        className={cn(
                                            "flex-1 gap-1 h-9",
                                            priority === 'high' && "bg-red-600 hover:bg-red-700 text-white"
                                        )}
                                        onClick={() => setPriority('high')}
                                    >
                                        <ArrowUp className="h-3.5 w-3.5" /> Alta
                                    </Button>
                                </div>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="task-desc">Descrição / Observações</Label>
                            <Textarea
                                id="task-desc"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Adicione links, detalhes ou notas extras..."
                                className="min-h-[100px] resize-none"
                            />
                        </div>

                        <div className="space-y-3">
                            <Label className="text-muted-foreground">Checklist</Label>
                            <div className="space-y-2">
                                {checklistItems.map((item, index) => (
                                    <div key={index} className="flex items-center gap-2 group">
                                        <span className="flex-1 text-sm truncate">{item}</span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 shrink-0 opacity-70 group-hover:opacity-100 text-destructive hover:text-destructive"
                                            onClick={() => handleRemoveChecklistItem(index)}
                                            aria-label="Remover item"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                                <div className="flex items-center gap-2">
                                    <Input
                                        placeholder="Adicionar item..."
                                        value={newChecklistItem}
                                        onChange={(e) => setNewChecklistItem(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddChecklistItem())}
                                    />
                                    <Button type="button" size="sm" onClick={handleAddChecklistItem} disabled={!newChecklistItem.trim()}>
                                        Adicionar
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={!canSubmit || isSubmitting} className="min-w-[120px]">
                            {isSubmitting ? 'Salvando...' : 'Criar Tarefa'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

