import { useEffect, useState, useCallback, useMemo } from "react";
import {
    DndContext,
    type DragEndEvent,
    DragOverlay,
    type DragStartEvent,
    PointerSensor,
    useSensor,
    useSensors,
    closestCorners,
} from "@dnd-kit/core";
import {
    SortableContext,
    horizontalListSortingStrategy,
    arrayMove,
} from "@dnd-kit/sortable";

import type { Bucket as BucketType, Task } from "@/shared/types";
import { Bucket } from "./Bucket";
import { TaskCard } from "./TaskCard";
import { CreateBucketModal } from "./CreateBucketModal";
import { CreateTaskModal } from "./CreateTaskModal";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, ArrowUp } from "lucide-react";

interface BoardViewProps {
    planId: string;
}

import { TaskDetailsModal } from "./TaskDetailsModal";

export function BoardView({ planId }: BoardViewProps) {
    const [buckets, setBuckets] = useState<BucketType[]>([]);
    const [tasks, setTasks] = useState<Record<string, Task[]>>({}); // bucketId -> tasks map
    const [activeTask, setActiveTask] = useState<Task | null>(null);
    const [activeBucket, setActiveBucket] = useState<BucketType | null>(null);
    const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

    // Modals state
    const [isBucketModalOpen, setIsBucketModalOpen] = useState(false);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [activeBucketIdForTask, setActiveBucketIdForTask] = useState<string | null>(null);

    const [taskSortBy, setTaskSortBy] = useState<'due_date' | 'priority'>('due_date');

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    );

    const loadData = useCallback(async () => {
        if (!window.electron) return;
        const bucketsData = await window.electron.getBuckets(planId);
        setBuckets(bucketsData);

        const tasksMap: Record<string, Task[]> = {};
        for (const bucket of bucketsData) {
            const bucketTasks = await window.electron.getTasks(bucket.id);
            tasksMap[bucket.id] = bucketTasks;
        }
        setTasks(tasksMap);
    }, [planId]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        loadData();
    }, [loadData]);

    const sortedTasksByBucket = useMemo(() => {
        const priorityOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };
        const sortTasks = (list: Task[]): Task[] => {
            if (taskSortBy === 'due_date') {
                return [...list].sort((a, b) => {
                    const dA = a.due_date ? new Date(a.due_date).getTime() : Infinity;
                    const dB = b.due_date ? new Date(b.due_date).getTime() : Infinity;
                    return dB - dA || 0;
                });
            }
            return [...list].sort((a, b) => {
                const pA = priorityOrder[a.priority || 'medium'] ?? 1;
                const pB = priorityOrder[b.priority || 'medium'] ?? 1;
                return pA - pB;
            });
        };
        const out: Record<string, Task[]> = {};
        for (const bucketId of Object.keys(tasks)) {
            out[bucketId] = sortTasks(tasks[bucketId] || []);
        }
        return out;
    }, [tasks, taskSortBy]);

    const handleDragStart = (event: DragStartEvent) => {
        const { active } = event;
        const data = active.data.current;

        if (data?.type === "Task") {
            setActiveTask(data.task);
            setActiveBucket(null);
        } else if (data?.type === "Bucket") {
            setActiveBucket(data.bucket);
            setActiveTask(null);
        }
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;

        if (!over) {
            setActiveTask(null);
            setActiveBucket(null);
            return;
        }

        const activeId = active.id as string;
        const overId = over.id as string;
        const activeData = active.data.current;

        // Handle Bucket Reordering
        if (activeData?.type === "Bucket") {
            if (activeId !== overId) {
                const oldIndex = buckets.findIndex(b => b.id === activeId);
                const newIndex = buckets.findIndex(b => b.id === overId);

                const newBuckets = arrayMove(buckets, oldIndex, newIndex);
                setBuckets(newBuckets);

                // Persist
                const updates = newBuckets.map((b, index) => ({ id: b.id, order: index + 1 }));
                await window.electron.reorderBuckets(updates);
            }
            setActiveBucket(null);
            return;
        }

        // Handle Task Movement
        // Finding source bucket
        let sourceBucketId = "";
        for (const bid in tasks) {
            if (tasks[bid].some(t => t.id === activeId)) {
                sourceBucketId = bid;
                break;
            }
        }

        // If over is a bucket
        let targetBucketId = "";
        const overBucket = buckets.find(b => b.id === overId);
        if (overBucket) {
            targetBucketId = overBucket.id;
        } else {
            // Over a task?
            for (const bid in tasks) {
                if (tasks[bid].some(t => t.id === overId)) {
                    targetBucketId = bid;
                    break;
                }
            }
        }

        if (sourceBucketId && targetBucketId) {
            await window.electron.moveTask(activeId, targetBucketId, 9999); // 9999 = end
            await loadData();
        }

        setActiveTask(null);
        setActiveBucket(null);
    };

    const handleCreateBucket = async (title: string) => {
        if (!window.electron) return;
        await window.electron.createBucket(planId, title);
        await loadData();
    };

    const handleCreateTask = async (
        title: string,
        description?: string,
        priority?: 'low' | 'medium' | 'high',
        dueDate?: Date,
        checklistItems?: string[]
    ) => {
        if (!window.electron || !activeBucketIdForTask) return;
        const due_date = dueDate ? dueDate.toISOString() : undefined;
        const task = await window.electron.createTask(activeBucketIdForTask, title, description, priority, due_date);
        if (checklistItems?.length) {
            for (const itemTitle of checklistItems) {
                await window.electron.createChecklistItem(task.id, itemTitle);
            }
        }
        await loadData();
    };

    const openTaskModal = (bucketId: string) => {
        setActiveBucketIdForTask(bucketId);
        setIsTaskModalOpen(true);
    };

    const handleEditBucket = useCallback(async (bucketId: string, newTitle: string) => {
        if (!window.electron) return;
        await window.electron.updateBucket(bucketId, newTitle);
        await loadData();
    }, [loadData]);

    const handleDeleteBucket = useCallback(async (bucketId: string) => {
        if (!window.electron) return;
        await window.electron.deleteBucket(bucketId);
        await loadData();
    }, [loadData]);

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="h-full flex flex-col">
                <div className="flex-none p-4 border-b flex justify-between items-center gap-4 flex-wrap bg-background/50 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                    <h2 className="text-xl font-bold">Quadro do Plano</h2>
                    <div className="flex items-center gap-1">
                        <span className="text-sm text-muted-foreground mr-2">Ordenar por:</span>
                        <Button
                            variant={taskSortBy === 'due_date' ? 'secondary' : 'ghost'}
                            size="sm"
                            className="gap-1.5"
                            onClick={() => setTaskSortBy('due_date')}
                            aria-label="Ordenar por data de vencimento"
                        >
                            <Calendar className="h-3.5 w-3.5" />
                            Data
                        </Button>
                        <Button
                            variant={taskSortBy === 'priority' ? 'secondary' : 'ghost'}
                            size="sm"
                            className="gap-1.5"
                            onClick={() => setTaskSortBy('priority')}
                            aria-label="Ordenar por prioridade"
                        >
                            <ArrowUp className="h-3.5 w-3.5" />
                            Prioridade
                        </Button>
                    </div>
                    <Button onClick={() => setIsBucketModalOpen(true)} size="sm"><Plus className="mr-2 h-4 w-4" /> Nova Lista</Button>
                </div>

                <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
                    <div className="flex h-full gap-6">
                        <SortableContext items={buckets.map(b => b.id)} strategy={horizontalListSortingStrategy}>
                            {buckets.map((bucket) => (
                                <Bucket
                                    key={bucket.id}
                                    bucket={bucket}
                                    tasks={sortedTasksByBucket[bucket.id] || []}
                                    onAddTask={openTaskModal}
                                    onTaskClick={setSelectedTaskId}
                                    onEditBucket={handleEditBucket}
                                    onDeleteBucket={handleDeleteBucket}
                                />
                            ))}
                        </SortableContext>
                    </div>
                </div>
            </div>
            <DragOverlay dropAnimation={null}>
                {activeTask ? (
                    <TaskCard task={activeTask} isOverlay />
                ) : null}
                {activeBucket ? (
                    <Bucket
                        bucket={activeBucket}
                        tasks={sortedTasksByBucket[activeBucket.id] || []}
                        isOverlay
                    />
                ) : null}
            </DragOverlay>

            <TaskDetailsModal
                taskId={selectedTaskId}
                open={!!selectedTaskId}
                onClose={() => setSelectedTaskId(null)}
                onUpdate={loadData}
            />

            <CreateBucketModal
                open={isBucketModalOpen}
                onOpenChange={setIsBucketModalOpen}
                onCreate={handleCreateBucket}
            />

            <CreateTaskModal
                open={isTaskModalOpen}
                onOpenChange={setIsTaskModalOpen}
                onCreate={handleCreateTask}
            />
        </DndContext>
    );
}
