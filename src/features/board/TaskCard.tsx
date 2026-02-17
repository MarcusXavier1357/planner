import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "@/shared/types";
import { Card, CardContent } from "@/components/ui/card";
import { CalendarIcon, AlertCircle, ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface TaskCardProps {
    task: Task;
    onDoubleClick?: () => void;
    attributes?: DraggableAttributes;
    listeners?: DraggableSyntheticListeners;
    isOverlay?: boolean;
    /** Nome do plano (ex.: na aba Geral) */
    planName?: string;
}

const priorityConfig = {
    low: {
        color: "text-blue-500 bg-blue-500/10",
        icon: ArrowDown,
        label: "Baixa"
    },
    medium: {
        color: "text-yellow-500 bg-yellow-500/10",
        icon: AlertCircle,
        label: "Média"
    },
    high: {
        color: "text-red-500 bg-red-500/10",
        icon: ArrowUp,
        label: "Alta"
    }
};

export function TaskCard({ task, onDoubleClick, attributes, listeners, isOverlay, planName }: TaskCardProps) {
    const priority = task.priority || 'medium';
    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.medium;
    const PriorityIcon = config.icon;

    return (
        <Card
            {...attributes}
            {...listeners}
            onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClick?.();
            }}
            className={cn(
                "cursor-grab active:cursor-grabbing transition-all border-l-4 overflow-hidden",
                !isOverlay && "hover:ring-2 hover:ring-primary/30",
                isOverlay && "ring-2 ring-primary shadow-xl rotate-2"
            )}
            style={{ borderLeftColor: priority === 'high' ? '#ef4444' : priority === 'medium' ? '#eab308' : '#3b82f6' }}
        >
            <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-sm font-semibold leading-tight flex-1">
                        {task.title}
                    </span>
                    {planName && (
                        <span className="text-[10px] font-medium text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded shrink-0 truncate max-w-[100px]" title={planName}>
                            {planName}
                        </span>
                    )}
                    <div className={cn(
                        "flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0",
                        config.color
                    )}>
                        <PriorityIcon className="h-3 w-3" />
                        {config.label}
                    </div>
                </div>

                {task.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                        {task.description}
                    </p>
                )}

                {(task.due_date) && (
                    <div className="flex items-center justify-between mt-auto pt-2 border-t border-muted">
                        {task.due_date && (
                            <div className="flex items-center text-[10px] font-medium text-muted-foreground bg-muted/50 px-2 py-0.5 rounded">
                                <CalendarIcon className="mr-1 h-3 w-3" />
                                {new Date(task.due_date).toLocaleDateString('pt-BR')}
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export function SortableTaskCard({ task, onDoubleClick, planName }: { task: Task; onDoubleClick?: () => void; planName?: string }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: task.id,
        data: {
            type: "Task",
            task,
        },
    });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
    };

    if (isDragging) {
        return (
            <div
                ref={setNodeRef}
                style={style}
                className="opacity-30 bg-primary/10 h-[100px] rounded-lg border border-dashed border-primary"
            />
        );
    }

    return (
        <div ref={setNodeRef} style={style}>
            <TaskCard
                task={task}
                onDoubleClick={onDoubleClick}
                attributes={attributes}
                listeners={listeners}
                planName={planName}
            />
        </div>
    );
}

