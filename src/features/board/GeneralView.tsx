import { useCallback, useEffect, useMemo, useState } from "react";
import {
    DndContext,
    type DragEndEvent,
    DragOverlay,
    type DragStartEvent,
    PointerSensor,
    useSensor,
    useSensors,
    closestCorners,
    useDroppable,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import type { Plan, Bucket as BucketType, Task } from "@/shared/types";
import { TaskCard } from "./TaskCard";
import { SortableTaskCard } from "./TaskCard";
import { CreateTaskModal } from "./CreateTaskModal";
import { TaskDetailsModal } from "./TaskDetailsModal";
import { Button } from "@/components/ui/button";
import { Plus, Calendar, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

const COLUMN_IDS = ["general-pendente", "general-em-andamento", "general-concluido"] as const;
const COLUMN_TITLES: Record<(typeof COLUMN_IDS)[number], string> = {
    "general-pendente": "Pendente",
    "general-em-andamento": "Em andamento",
    "general-concluido": "Concluído",
};

interface GeneralViewProps {
    plans: Plan[];
}

export function GeneralView({ plans }: GeneralViewProps) {
    const [bucketsByPlanId, setBucketsByPlanId] = useState<Record<string, BucketType[]>>({});
    const [bucketIdToMeta, setBucketIdToMeta] = useState<
        Record<string, { planId: string; bucketTitle: string }>
    >({});
    const [tasksByBucketId, setTasksByBucketId] = useState<Record<string, Task[]>>({});
    const [activeTask, setActiveTask] = useState<Task | null>(null);
    const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [targetColumnTitle, setTargetColumnTitle] = useState<string | null>(null);
    const [taskSortBy, setTaskSortBy] = useState<"due_date" | "priority">("due_date");

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 8 },
        })
    );

    const loadData = useCallback(async () => {
        if (!window.electron) return;
        const bucketsByPlan: Record<string, BucketType[]> = {};
        const meta: Record<string, { planId: string; bucketTitle: string }> = {};
        const tasksByBucket: Record<string, Task[]> = {};

        for (const plan of plans) {
            const buckets = await window.electron.getBuckets(plan.id);
            bucketsByPlan[plan.id] = buckets;
            for (const b of buckets) {
                meta[b.id] = { planId: plan.id, bucketTitle: b.title };
                const tasks = await window.electron.getTasks(b.id);
                tasksByBucket[b.id] = tasks;
            }
        }
        setBucketsByPlanId(bucketsByPlan);
        setBucketIdToMeta(meta);
        setTasksByBucketId(tasksByBucket);
    }, [plans]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const planIdToTitle = useMemo(() => {
        const m: Record<string, string> = {};
        for (const p of plans) m[p.id] = p.title;
        return m;
    }, [plans]);

    const priorityOrder: Record<string, number> = useMemo(
        () => ({ high: 0, medium: 1, low: 2 }),
        []
    );
    const sortTasks = useCallback(
        (list: Task[]): Task[] => {
            if (taskSortBy === "due_date") {
                return [...list].sort((a, b) => {
                    const dA = a.due_date ? new Date(a.due_date).getTime() : Infinity;
                    const dB = b.due_date ? new Date(b.due_date).getTime() : Infinity;
                    return dB - dA || 0;
                });
            }
            return [...list].sort((a, b) => {
                const pA = priorityOrder[a.priority || "medium"] ?? 1;
                const pB = priorityOrder[b.priority || "medium"] ?? 1;
                return pA - pB;
            });
        },
        [taskSortBy, priorityOrder]
    );

    const tasksByColumn = useMemo(() => {
        const pendente: Task[] = [];
        const emAndamento: Task[] = [];
        const concluido: Task[] = [];
        for (const bucketId of Object.keys(tasksByBucketId)) {
            const meta = bucketIdToMeta[bucketId];
            if (!meta) continue;
            const list = tasksByBucketId[bucketId] || [];
            if (meta.bucketTitle === "Pendente") pendente.push(...list);
            else if (meta.bucketTitle === "Em andamento") emAndamento.push(...list);
            else if (meta.bucketTitle === "Concluído") concluido.push(...list);
        }
        return {
            "general-pendente": sortTasks(pendente),
            "general-em-andamento": sortTasks(emAndamento),
            "general-concluido": sortTasks(concluido),
        };
    }, [tasksByBucketId, bucketIdToMeta, sortTasks]);

    const handleDragStart = (event: DragStartEvent) => {
        const data = event.active.data.current;
        if (data?.type === "Task") setActiveTask(data.task as Task);
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveTask(null);
        if (!over) return;

        const overId = over.id as string;
        if (!COLUMN_IDS.includes(overId as (typeof COLUMN_IDS)[number])) return;

        const targetBucketTitle = COLUMN_TITLES[overId as (typeof COLUMN_IDS)[number]];
        const activeData = active.data.current;
        if (activeData?.type !== "Task") return;

        const task = activeData.task as Task;
        const meta = bucketIdToMeta[task.bucket_id];
        if (!meta) return;

        const planBuckets = bucketsByPlanId[meta.planId];
        if (!planBuckets) return;

        const targetBucket = planBuckets.find((b) => b.title === targetBucketTitle);
        if (!targetBucket || targetBucket.id === task.bucket_id) return;

        await window.electron.moveTask(task.id, targetBucket.id, 9999);
        await loadData();
    };

    const openAddTask = (columnId: (typeof COLUMN_IDS)[number]) => {
        setTargetColumnTitle(COLUMN_TITLES[columnId]);
        setIsTaskModalOpen(true);
    };

    const handleCreateTask = async (
        title: string,
        description?: string,
        priority?: "low" | "medium" | "high",
        dueDate?: Date,
        checklistItems?: string[],
        bucketId?: string
    ) => {
        if (!window.electron || !bucketId) return;
        const due_date = dueDate ? dueDate.toISOString() : undefined;
        const task = await window.electron.createTask(
            bucketId,
            title,
            description,
            priority,
            due_date
        );
        if (checklistItems?.length) {
            for (const itemTitle of checklistItems) {
                await window.electron.createChecklistItem(task.id, itemTitle);
            }
        }
        await loadData();
    };

    function GeneralColumn({
        columnId,
        title,
        tasks,
    }: {
        columnId: (typeof COLUMN_IDS)[number];
        title: string;
        tasks: Task[];
    }) {
        const { setNodeRef, isOver } = useDroppable({ id: columnId });
        return (
            <div
                ref={setNodeRef}
                className={cn(
                    "flex flex-col shrink-0 w-80 rounded-xl border bg-muted/40 transition-colors",
                    isOver && "ring-2 ring-primary/50"
                )}
            >
                <div className="flex items-center gap-2 mb-3 px-3 py-2 border-b bg-background/40 rounded-t-xl">
                    <h3 className="font-bold text-sm uppercase tracking-wider flex-1">
                        {title}
                        <span className="ml-2 bg-muted-foreground/20 text-muted-foreground px-2 py-0.5 rounded-full text-[10px] font-medium">
                            {tasks.length}
                        </span>
                    </h3>
                </div>
                <div className="flex-1 min-h-0 p-2 flex flex-col gap-2 min-h-[200px] overflow-y-auto">
                    <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                        {tasks.map((task) => (
                            <SortableTaskCard
                                key={task.id}
                                task={task}
                                planName={planIdToTitle[bucketIdToMeta[task.bucket_id]?.planId ?? ""]}
                                onDoubleClick={() => setSelectedTaskId(task.id)}
                            />
                        ))}
                    </SortableContext>
                    <Button
                        variant="ghost"
                        className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-background/50 mt-1 h-9 px-3"
                        onClick={() => openAddTask(columnId)}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        <span className="text-xs font-medium">Adicionar Tarefa</span>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="h-full flex flex-col">
                <div className="flex-none p-4 border-b flex justify-between items-center gap-4 flex-wrap bg-background/50 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                    <h2 className="text-xl font-bold">Geral</h2>
                    <div className="flex items-center gap-1">
                        <span className="text-sm text-muted-foreground mr-2">Ordenar por:</span>
                        <Button
                            variant={taskSortBy === "due_date" ? "secondary" : "ghost"}
                            size="sm"
                            className="gap-1.5"
                            onClick={() => setTaskSortBy("due_date")}
                            aria-label="Ordenar por data de vencimento"
                        >
                            <Calendar className="h-3.5 w-3.5" />
                            Data
                        </Button>
                        <Button
                            variant={taskSortBy === "priority" ? "secondary" : "ghost"}
                            size="sm"
                            className="gap-1.5"
                            onClick={() => setTaskSortBy("priority")}
                            aria-label="Ordenar por prioridade"
                        >
                            <ArrowUp className="h-3.5 w-3.5" />
                            Prioridade
                        </Button>
                    </div>
                </div>

                <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
                    <div className="flex h-full gap-6">
                        <GeneralColumn
                            columnId="general-pendente"
                            title="Pendente"
                            tasks={tasksByColumn["general-pendente"]}
                        />
                        <GeneralColumn
                            columnId="general-em-andamento"
                            title="Em andamento"
                            tasks={tasksByColumn["general-em-andamento"]}
                        />
                        <GeneralColumn
                            columnId="general-concluido"
                            title="Concluído"
                            tasks={tasksByColumn["general-concluido"]}
                        />
                    </div>
                </div>
            </div>

            <DragOverlay dropAnimation={null}>
                {activeTask ? (
                    <TaskCard
                        task={activeTask}
                        isOverlay
                        planName={planIdToTitle[bucketIdToMeta[activeTask.bucket_id]?.planId ?? ""]}
                    />
                ) : null}
            </DragOverlay>

            <TaskDetailsModal
                taskId={selectedTaskId}
                open={!!selectedTaskId}
                onClose={() => setSelectedTaskId(null)}
                onUpdate={loadData}
            />

            <CreateTaskModal
                open={isTaskModalOpen}
                onOpenChange={setIsTaskModalOpen}
                onCreate={handleCreateTask}
                mode="general"
                plans={plans}
                targetBucketTitle={targetColumnTitle ?? undefined}
            />
        </DndContext>
    );
}
