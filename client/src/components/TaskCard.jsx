import {
  CalendarDays,
  Check,
  Circle,
  Flag,
  Pencil,
  Trash2,
} from "lucide-react";

const statusClass = {
  Pending: "pending",
  "In Progress": "in-progress",
  Completed: "completed",
};

function formatDueDate(date) {
  if (!date) return "No due date";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const complete = task.status === "Completed";

  return (
    <article className={`task-card${complete ? " is-complete" : ""}`}>
      <button
        type="button"
        className={`task-check${complete ? " checked" : ""}`}
        aria-label={complete ? "Mark task pending" : "Mark task completed"}
        onClick={() =>
          onStatusChange(task, complete ? "Pending" : "Completed")
        }
      >
        {complete ? <Check size={15} /> : <Circle size={17} />}
      </button>
      <div className="task-card-main">
        <div className="task-title-row">
          <h3>{task.title}</h3>
          <span className={`status-pill ${statusClass[task.status] || ""}`}>
            {task.status}
          </span>
        </div>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-meta">
          <span>
            <CalendarDays size={14} />
            {formatDueDate(task.dueDate)}
          </span>
          <span className={`priority-label priority-${task.priority.toLowerCase()}`}>
            <Flag size={14} />
            {task.priority}
          </span>
        </div>
      </div>
      <div className="task-actions">
        <button type="button" className="icon-button" aria-label="Edit task" onClick={() => onEdit(task)}>
          <Pencil size={16} />
        </button>
        <button type="button" className="icon-button danger-hover" aria-label="Delete task" onClick={() => onDelete(task)}>
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}
