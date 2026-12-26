import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownUp,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  ClipboardList,
  Clock3,
  Flag,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Plus,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getApiError, taskApi } from "../api";
import DeleteDialog from "../components/DeleteDialog";
import TaskCard from "../components/TaskCard";
import TaskDialog from "../components/TaskDialog";
import { useAuth } from "../context/auth-hooks";

const statusOptions = ["Pending", "In Progress", "Completed"];
const priorityOptions = ["Low", "Medium", "High"];
const todayLabel = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
}).format();

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "TF";
}

function StatCard({ icon: Icon, label, value, detail, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function Sidebar({ user, onLogout, currentPath }) {
  return (
    <aside className="sidebar">
      <Link to="/dashboard" className="brand">
        <span className="brand-mark"><ListTodo size={20} strokeWidth={2.4} /></span>
        <span>taskflow</span>
        <span className="brand-dot">.</span>
      </Link>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        <NavLink to="/dashboard" className={({ isActive }) => `nav-link${isActive && currentPath === "/dashboard" ? " active" : ""}`}>
          <LayoutDashboard size={18} /> Overview
        </NavLink>
        <NavLink to="/tasks" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
          <ClipboardList size={18} /> My tasks
        </NavLink>
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-tip">
        <span className="tip-icon"><Sparkles size={17} /></span>
        <strong>Small steps add up.</strong>
        <p>Keep your focus on what matters today.</p>
      </div>
      <div className="profile-row">
        <div className="avatar">{getInitials(user?.name)}</div>
        <div className="profile-copy">
          <strong>{user?.name || "TaskFlow user"}</strong>
          <span>{user?.email || "Your workspace"}</span>
        </div>
        <button type="button" className="icon-button logout-button" aria-label="Log out" title="Log out" onClick={onLogout}>
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}

export default function Dashboard({ tasksOnly = false }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [allTasks, setAllTasks] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [toast, setToast] = useState(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const params = useMemo(() => {
    const query = { sortBy, order };
    if (search) query.search = search;
    if (status) query.status = status;
    if (priority) query.priority = priority;
    return query;
  }, [search, status, priority, sortBy, order]);

  const showToast = useCallback((message, tone = "success") => {
    setToast({ message, tone });
  }, []);

  const refreshVisible = useCallback(async () => {
    const result = await taskApi.list(params);
    setTasks(result);
  }, [params]);

  const refreshAfterMutation = useCallback(async () => {
    try {
      const [all, visible] = await Promise.all([
        taskApi.list({ sortBy: "createdAt", order: "desc" }),
        taskApi.list(params),
      ]);
      setAllTasks(all);
      setTasks(visible);
    } catch (error) {
      setPageError(getApiError(error, "Saved successfully, but the task list could not refresh."));
    }
  }, [params]);

  useEffect(() => {
    let active = true;
    taskApi.list({ sortBy: "createdAt", order: "desc" })
      .then((result) => {
        if (active) setAllTasks(result);
      })
      .catch((error) => {
        if (active) setPageError(getApiError(error, "Could not load your task summary."));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    taskApi.list(params, controller.signal)
      .then((result) => {
        setTasks(result);
        setPageError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setPageError(getApiError(error, "Could not load tasks."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [params]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const stats = useMemo(() => {
    const completed = allTasks.filter((task) => task.status === "Completed").length;
    const pending = allTasks.filter((task) => task.status === "Pending").length;
    const inProgress = allTasks.filter((task) => task.status === "In Progress").length;
    return {
      total: allTasks.length,
      completed,
      pending,
      inProgress,
      percent: allTasks.length ? Math.round((completed / allTasks.length) * 100) : 0,
    };
  }, [allTasks]);

  const openCreateDialog = () => {
    setEditingTask(null);
    setTaskDialogOpen(true);
  };

  const openEditDialog = (task) => {
    setEditingTask(task);
    setTaskDialogOpen(true);
  };

  const saveTask = async (payload) => {
    if (editingTask) {
      await taskApi.update(editingTask._id, payload);
      showToast("Task updated.");
    } else {
      await taskApi.create(payload);
      showToast("Task created.");
    }
    await refreshAfterMutation();
  };

  const changeStatus = async (task, nextStatus) => {
    try {
      await taskApi.updateStatus(task._id, nextStatus);
      await refreshAfterMutation();
      showToast(nextStatus === "Completed" ? "Task completed." : "Task moved to pending.");
    } catch (error) {
      showToast(getApiError(error, "Could not update task status."), "error");
    }
  };

  const confirmDelete = async () => {
    if (!deletingTask) return;
    setDeleting(true);
    try {
      await taskApi.remove(deletingTask._id);
      setDeletingTask(null);
      await refreshAfterMutation();
      showToast("Task deleted.");
    } catch (error) {
      showToast(getApiError(error, "Could not delete this task."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const visibleTasks = tasksOnly ? tasks : tasks.slice(0, 5);
  const hasFilters = Boolean(search || status || priority);
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  return (
    <div className="app-shell">
      <Sidebar user={user} onLogout={logout} currentPath={location.pathname} />
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{tasksOnly ? "My tasks" : "Overview"}</strong></div>
          <div className="topbar-actions">
            <div className="topbar-date">{todayLabel}</div>
            <div className="avatar topbar-avatar" title={user?.name}>{getInitials(user?.name)}</div>
          </div>
        </header>

        <div className="page-content">
          {!tasksOnly && (
            <>
              <section className="welcome-row">
                <div>
                  <span className="eyebrow">YOUR PERSONAL WORKSPACE</span>
                  <h1>Good to see you, {firstName}<span className="wave">.</span></h1>
                  <p>Here’s what’s happening with your tasks today.</p>
                </div>
                <button type="button" className="button button-primary" onClick={openCreateDialog}>
                  <Plus size={18} /> New task
                </button>
              </section>
              <section className="stats-grid" aria-label="Task statistics">
                <StatCard icon={ClipboardList} label="Total tasks" value={stats.total} detail="Across your workspace" tone="purple" />
                <StatCard icon={CircleDashed} label="Pending" value={stats.pending} detail="Ready when you are" tone="amber" />
                <StatCard icon={Clock3} label="In progress" value={stats.inProgress} detail="Currently underway" tone="blue" />
                <StatCard icon={CheckCircle2} label="Completed" value={stats.completed} detail={`${stats.percent}% completion rate`} tone="green" />
              </section>
              <section className="progress-panel">
                <div className="progress-copy">
                  <div className="progress-icon"><Target size={18} /></div>
                  <div>
                    <strong>Your progress</strong>
                    <span>{stats.completed} of {stats.total} tasks completed</span>
                  </div>
                </div>
                <div className="progress-track" role="progressbar" aria-valuenow={stats.percent} aria-valuemin="0" aria-valuemax="100" aria-label="Task completion">
                  <div className="progress-value" style={{ width: `${stats.percent}%` }} />
                </div>
                <strong className="progress-percent">{stats.percent}%</strong>
              </section>
            </>
          )}

          <section className="task-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{tasksOnly ? "STAY ON TOP OF IT" : "YOUR WORK, AT A GLANCE"}</span>
                <h2>{tasksOnly ? "My tasks" : "Recent tasks"}</h2>
                <p>{tasksOnly ? "Search, filter, and manage everything on your list." : "A quick look at what you’re working on."}</p>
              </div>
              <div className="section-heading-actions">
                {!tasksOnly && <Link className="text-link" to="/tasks">View all <ArrowRight size={16} /></Link>}
                <button type="button" className="button button-primary compact-button" onClick={openCreateDialog}>
                  <Plus size={17} /> Add task
                </button>
              </div>
            </div>

            <div className="task-toolbar">
              <label className="search-box">
                <Search size={17} />
                <input aria-label="Search tasks" value={searchInput} onChange={(event) => { setLoading(true); setPageError(""); setSearchInput(event.target.value); }} placeholder="Search your tasks..." />
                {searchInput && <button type="button" aria-label="Clear search" onClick={() => { setLoading(true); setSearchInput(""); }}><X size={15} /></button>}
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by status</span>
                <select value={status} onChange={(event) => { setLoading(true); setPageError(""); setStatus(event.target.value); }}>
                  <option value="">All statuses</option>
                  {statusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by priority</span>
                <select value={priority} onChange={(event) => { setLoading(true); setPageError(""); setPriority(event.target.value); }}>
                  <option value="">All priorities</option>
                  {priorityOptions.map((option) => <option key={option} value={option}>{option} priority</option>)}
                </select>
              </label>
              <button type="button" className="sort-button" title="Change sort order" onClick={() => { setLoading(true); setOrder((current) => current === "asc" ? "desc" : "asc"); }}>
                <ArrowDownUp size={16} /><span>{sortBy === "dueDate" ? "Due date" : "Newest"}</span>
              </button>
              <label className="sr-only" htmlFor="task-sort">Sort tasks</label>
              <select id="task-sort" className="sort-select" value={sortBy} onChange={(event) => { setLoading(true); setSortBy(event.target.value); }}>
                <option value="createdAt">Created date</option>
                <option value="dueDate">Due date</option>
              </select>
            </div>

            {pageError && (
              <div className="inline-error" role="alert">
                <span>{pageError}</span>
                <button type="button" onClick={() => { setLoading(true); setPageError(""); refreshVisible().catch((error) => setPageError(getApiError(error))).finally(() => setLoading(false)); }}>Try again</button>
              </div>
            )}
            {loading ? (
              <div className="task-list" aria-label="Loading tasks">
                {[0, 1, 2].map((item) => <div className="task-skeleton" key={item}><span /><div><i /><i /><i /></div></div>)}
              </div>
            ) : visibleTasks.length > 0 ? (
              <>
                <div className="task-list">
                  {visibleTasks.map((task) => (
                    <TaskCard key={task._id} task={task} onEdit={openEditDialog} onDelete={setDeletingTask} onStatusChange={changeStatus} />
                  ))}
                </div>
                {!tasksOnly && tasks.length > visibleTasks.length && (
                  <Link to="/tasks" className="view-more-link">View all {tasks.length} tasks <ArrowRight size={16} /></Link>
                )}
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-icon"><Flag size={21} /></div>
                <h3>{hasFilters ? "No tasks match those filters" : "Your task list is clear"}</h3>
                <p>{hasFilters ? "Try another search or clear a filter." : "Add your first task to start building momentum."}</p>
                {hasFilters ? (
                  <button type="button" className="button button-secondary" onClick={() => { setLoading(true); setSearchInput(""); setSearch(""); setStatus(""); setPriority(""); }}>Clear filters</button>
                ) : (
                  <button type="button" className="button button-primary" onClick={openCreateDialog}><Plus size={17} /> Create a task</button>
                )}
              </div>
            )}
          </section>
          <footer className="page-footer">Made for meaningful progress <span>·</span> TaskFlow</footer>
        </div>
      </main>

      {taskDialogOpen && <TaskDialog key={editingTask?._id || "new-task"} task={editingTask} onClose={() => setTaskDialogOpen(false)} onSave={saveTask} />}
      <DeleteDialog task={deletingTask} onCancel={() => setDeletingTask(null)} onConfirm={confirmDelete} deleting={deleting} />
      {toast && <div className={`toast toast-${toast.tone}`} role="status">{toast.message}</div>}
    </div>
  );
}
