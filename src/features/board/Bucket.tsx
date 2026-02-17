import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Bucket as BucketType, Task } from "@/shared/types";
import { SortableTaskCard } from "./TaskCard";
import { cn } from "@/lib/utils";
import { Plus, GripVertical, ChevronRight, ChevronDown, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface BucketProps {
    bucket: BucketType;
    tasks: Task[];
    onAddTask?: (bucketId: string) => void;
    onTaskClick?: (taskId: string) => void;
    onEditBucket?: (bucketId: string, newTitle: string) => void;
    onDeleteBucket?: (bucketId: string) => void;
    isOverlay?: boolean;
    attributes?: DraggableAttributes;
    listeners?: DraggableSyntheticListeners;
}

export function Bucket({ bucket, tasks, onAddTask, onTaskClick, onEditBucket, onDeleteBucket, isOverlay, attributes, listeners }: BucketProps) {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(bucket.title);

    const {
        attributes: sortableAttributes,
        listeners: sortableListeners,
        setNodeRef: setSortableRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: bucket.id,
        disabled: isOverlay,
        data: {
            type: "Bucket",
            bucket,
        },
    });

    const { setNodeRef: setDroppableRef } = useDroppable({
        id: bucket.id,
        disabled: isOverlay,
        data: {
            type: "Bucket",
            bucket,
        },
    });

    const style = {
        transform: CSS.Translate.toString(transform),
        transition,
    };

    if (isDragging) {
        return (
            <div
                ref={setSortableRef}
                style={style}
                className="w-80 shrink-0 opacity-30 bg-primary/5 rounded-xl border-2 border-dashed border-primary/20 min-h-[500px]"
            />
        );
    }

    const finalAttributes = attributes || sortableAttributes;
    const finalListeners = listeners || sortableListeners;

    return (
        <div
            ref={setSortableRef}
            style={style}
            className={cn(
                "flex flex-col shrink-0 transition-all duration-300 w-80",
                isCollapsed ? "h-fit" : "h-full"
            )}
        >
            <div className={cn(
                "flex items-center gap-2 mb-3 px-1 group/header bg-background/40 backdrop-blur-sm p-2 rounded-t-lg border-b border-transparent transition-all",
                isCollapsed && "border-primary/20 bg-muted/30 rounded-lg mb-0"
            )}>
                <div
                    {...finalAttributes}
                    {...finalListeners}
                    className="cursor-grab active:cursor-grabbing text-muted-foreground/30 hover:text-muted-foreground transition-colors shrink-0"
                >
                    <GripVertical className="h-4 w-4" />
                </div>

                {isEditing ? (
                    <Input
                        className="flex-1 h-8 text-sm font-bold uppercase tracking-wider"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onBlur={() => {
                            const title = editTitle.trim() || bucket.title;
                            onEditBucket?.(bucket.id, title);
                            setIsEditing(false);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.currentTarget.blur();
                            }
                        }}
                        autoFocus
                    />
                ) : (
                    <h3 className="font-bold text-sm text-foreground/90 uppercase tracking-wider flex-1 truncate">
                        {bucket.title}
                        <span className="ml-2 bg-muted-foreground/20 text-muted-foreground px-2 py-0.5 rounded-full text-[10px] font-medium">
                            {tasks.length}
                        </span>
                    </h3>
                )}

                {!isOverlay && (
                    <>
                        {!isEditing && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-muted-foreground hover:bg-muted shrink-0"
                                onClick={() => {
                                    setEditTitle(bucket.title);
                                    setIsEditing(true);
                                }}
                                aria-label="Editar lista"
                            >
                                <Pencil className="h-3.5 w-3.5" />
                            </Button>
                        )}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:bg-destructive/10 hover:text-destructive shrink-0"
                            onClick={() => {
                                if (confirm('Excluir esta lista e todas as tarefas dentro dela?')) {
                                    onDeleteBucket?.(bucket.id);
                                }
                            }}
                            aria-label="Excluir lista"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    </>
                )}

                <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-muted-foreground hover:bg-muted shrink-0"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                >
                    {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
            </div>

            <div
                ref={setDroppableRef}
                className={cn(
                    "flex-1 min-h-0 bg-muted/40 rounded-b-xl p-2 flex flex-col gap-2 min-h-[200px] transition-all duration-300 origin-top overflow-y-auto",
                    "border border-transparent",
                    isCollapsed ? "max-h-0 min-h-0 opacity-0 scale-y-0" : "max-h-full opacity-100 scale-y-100"
                )}
            >
                {!isCollapsed && (
                    <>
                        <SortableContext
                            items={tasks.map(t => t.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {tasks.map((task) => (
                                <SortableTaskCard key={task.id} task={task} onDoubleClick={() => onTaskClick?.(task.id)} />
                            ))}
                        </SortableContext>

                        <Button
                            variant="ghost"
                            className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-background/50 mt-1 h-9 px-3"
                            onClick={() => onAddTask?.(bucket.id)}
                        >
                            <Plus className="h-4 w-4 mr-2" />
                            <span className="text-xs font-medium">Adicionar Tarefa</span>
                        </Button>
                    </>
                )}
            </div>
        </div>
    );
}
