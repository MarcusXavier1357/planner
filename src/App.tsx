import { useEffect, useState } from "react";
import type { Plan } from "@/shared/types";
import { BoardView } from "@/features/board/BoardView";
import { GeneralView } from "@/features/board/GeneralView";
import { CreatePlanModal } from "@/features/plans/CreatePlanModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Layout, Sun, Moon, Pencil, Trash2, PanelLeftClose, PanelLeft, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

export const GENERAL_PLAN_ID = "general";

function App() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openAtLogin, setOpenAtLogin] = useState(false);

  useEffect(() => {
    let ignore = false;
    const init = async () => {
      if (!window.electron) return;
      const data = await window.electron.getPlans();
      if (ignore) return;
      setPlans(data);
      if (data.length > 0) {
        setActivePlanId(prev => prev || data[0].id);
      }
    };
    init();
    document.documentElement.classList.add('dark'); // Default to dark mode
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    let ignore = false;
    const loadLoginSettings = async () => {
      if (!window.electron?.getLoginItemSettings) return;
      const settings = await window.electron.getLoginItemSettings();
      if (!ignore) setOpenAtLogin(settings.openAtLogin);
    };
    loadLoginSettings();
    return () => { ignore = true; };
  }, []);

  const handleOpenAtLoginChange = async (checked: boolean) => {
    if (!window.electron?.setLoginItemSettings) return;
    await window.electron.setLoginItemSettings(checked);
    setOpenAtLogin(checked);
  };

  const handleCreatePlan = async (title: string) => {
    if (!window.electron) return;
    const newPlan = await window.electron.createPlan(title);
    setPlans(prev => [newPlan, ...prev]);
    setActivePlanId(newPlan.id);
  };

  const handleEditPlan = async (planId: string, newTitle: string) => {
    if (planId === GENERAL_PLAN_ID || !window.electron) return;
    const title = newTitle.trim();
    if (!title) {
      setEditingPlanId(null);
      return;
    }
    await window.electron.updatePlan(planId, title);
    setPlans(prev => prev.map(p => p.id === planId ? { ...p, title } : p));
    setEditingPlanId(null);
  };

  const handleDeletePlan = async (planId: string) => {
    if (planId === GENERAL_PLAN_ID) return;
    if (!confirm("Excluir este plano e todo o conteúdo (listas e tarefas)?")) return;
    if (!window.electron) return;
    await window.electron.deletePlan(planId);
    setPlans(prev => prev.filter(p => p.id !== planId));
    if (activePlanId === planId) {
      const remaining = plans.filter(p => p.id !== planId);
      setActivePlanId(remaining.length > 0 ? remaining[0].id : GENERAL_PLAN_ID);
    }
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(newTheme);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Sidebar */}
      <aside
        className={cn(
          "shrink-0 border-r bg-muted/30 flex flex-col transition-[width] duration-200 ease-in-out overflow-hidden",
          sidebarCollapsed ? "w-14" : "w-64"
        )}
      >
        <div className={cn("border-b flex items-center gap-2 flex-nowrap", sidebarCollapsed ? "p-2 justify-center" : "p-4")}>
          <Layout className="h-6 w-6 shrink-0 text-primary" />
          {!sidebarCollapsed && <h1 className="font-bold text-lg tracking-tight truncate min-w-0">Planner</h1>}
          <Button
            variant="ghost"
            size="icon"
            className={cn("shrink-0 ml-auto", sidebarCollapsed && "ml-0")}
            onClick={() => setSidebarCollapsed(prev => !prev)}
            aria-label={sidebarCollapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
          >
            {sidebarCollapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <div className="space-y-1">
            {/* Item Geral fixo */}
            <div
              className={cn(
                "flex items-center gap-1 rounded-md",
                sidebarCollapsed ? "justify-center px-0 py-1.5" : "px-2 py-1.5",
                activePlanId === GENERAL_PLAN_ID
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              )}
            >
              {sidebarCollapsed ? (
                <button
                  type="button"
                  onClick={() => setActivePlanId(GENERAL_PLAN_ID)}
                  title="Geral"
                  aria-label="Geral"
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-medium transition-colors",
                    activePlanId === GENERAL_PLAN_ID
                      ? "text-primary-foreground"
                      : "hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActivePlanId(GENERAL_PLAN_ID)}
                  className={cn(
                    "flex-1 text-left px-1 py-1 rounded text-sm font-medium min-w-0 truncate transition-colors",
                    activePlanId === GENERAL_PLAN_ID
                      ? "text-primary-foreground"
                      : "hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  Geral
                </button>
              )}
            </div>
            {!sidebarCollapsed && (
              <h2 className="px-2 text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
                Meus Planos
              </h2>
            )}
            {plans.map(plan => (
              <div
                key={plan.id}
                className={cn(
                  "flex items-center gap-1 rounded-md group",
                  sidebarCollapsed ? "justify-center px-0 py-1.5" : "px-2 py-1.5",
                  activePlanId === plan.id && editingPlanId !== plan.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                )}
              >
                {sidebarCollapsed ? (
                  <button
                    type="button"
                    onClick={() => setActivePlanId(plan.id)}
                    title={plan.title}
                    aria-label={plan.title}
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-medium transition-colors",
                      activePlanId === plan.id
                        ? "text-primary-foreground"
                        : "hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    {plan.title[0]?.toUpperCase() ?? "?"}
                  </button>
                ) : editingPlanId === plan.id ? (
                  <Input
                    className="flex-1 h-8 text-sm font-medium min-w-0"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onBlur={() => {
                      handleEditPlan(plan.id, editingTitle);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    autoFocus
                  />
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActivePlanId(plan.id)}
                      className={cn(
                        "flex-1 text-left px-1 py-1 rounded text-sm font-medium min-w-0 truncate transition-colors",
                        activePlanId === plan.id
                          ? "text-primary-foreground"
                          : "hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      {plan.title}
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "h-7 w-7 shrink-0",
                        activePlanId === plan.id
                          ? "text-primary-foreground/80 hover:bg-primary-foreground/20"
                          : "hover:bg-accent"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTitle(plan.title);
                        setEditingPlanId(plan.id);
                      }}
                      aria-label="Editar plano"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "h-7 w-7 shrink-0 hover:bg-destructive/10 hover:text-destructive",
                        activePlanId === plan.id && "text-primary-foreground/80 hover:bg-primary-foreground/20 hover:text-destructive"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePlan(plan.id);
                      }}
                      aria-label="Excluir plano"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 border-t space-y-2">
          <Button
            onClick={() => setIsCreateModalOpen(true)}
            variant="outline"
            className={cn("w-full justify-start", sidebarCollapsed && "px-2 justify-center")}
            aria-label="Novo Plano"
          >
            <Plus className={cn("h-4 w-4", !sidebarCollapsed && "mr-2")} />
            {!sidebarCollapsed && "Novo Plano"}
          </Button>
          {typeof window !== 'undefined' && window.electron && (
            <label className={cn("flex items-center gap-2 cursor-pointer", sidebarCollapsed && "justify-center")}>
              <Checkbox
                id="openAtLogin"
                checked={openAtLogin}
                onCheckedChange={(c) => handleOpenAtLoginChange(!!c)}
              />
              {!sidebarCollapsed && (
                <span className="text-sm text-muted-foreground">Iniciar com o Windows</span>
              )}
            </label>
          )}
          <div className={cn("pt-2 flex", sidebarCollapsed ? "justify-center" : "justify-end")}>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'light' ? 'Modo escuro' : 'Modo claro'}>
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden bg-background/50 relative">
        <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]"></div>

        {activePlanId === GENERAL_PLAN_ID ? (
          <GeneralView plans={plans} />
        ) : activePlanId ? (
          <BoardView planId={activePlanId} />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            Selecione ou crie um plano para começar
          </div>
        )}
      </main>

      <CreatePlanModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
        onCreate={handleCreatePlan}
      />
    </div>
  );
}

export default App;
