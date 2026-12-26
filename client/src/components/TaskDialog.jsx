import { useState } from "react";
import { X } from "lucide-react";
import { getApiError } from "../api";

const blankTask = {
  title: "",
  description: "",
  status: "Pending",
  priority: "Medium",
  dueDate: "",
};

function getInitialForm(task) {
  if (!task) return blankTask;
  return {
    title: task.title || "",
    description: task.description || "",
    status: task.status || "Pending",
    priority: task.priority || "Medium",
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
  };
}

export default function TaskDialog({ task, onClose, onSave }) {
  const [form, setForm] = useState(() => getInitialForm(task));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Add a title before saving this task.");
      return;
    }
    if (form.title.trim().length > 200 || form.description.length > 5000) {
      setError("Keep the title under 200 and description under 5,000 characters.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        dueDate: form.dueDate || null,
      });
      onClose();
    } catch (saveError) {
      setError(getApiError(saveError, "Unable to save this task."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="task-dialog-title">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{task ? "TASK DETAILS" : "NEW TASK"}</span>
            <h2 id="task-dialog-title">{task ? "Edit task" : "Create a task"}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose} disabled={saving}>
            <X size={19} />
          </button>
        </div>
        <form onSubmit={submit} className="task-form">
          <label>
            Task title
            <input name="title" value={form.title} onChange={updateField} maxLength={200} autoFocus required placeholder="What needs to get done?" />
          </label>
          <label>
            Description <span className="optional-label">Optional</span>
            <textarea name="description" value={form.description} onChange={updateField} maxLength={5000} rows={4} placeholder="Add a few details..." />
          </label>
          <div className="form-grid">
            <label>
              Status
              <select name="status" value={form.status} onChange={updateField}>
                <option>Pending</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </label>
            <label>
              Priority
              <select name="priority" value={form.priority} onChange={updateField}>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </label>
          </div>
          <label>
            Due date <span className="optional-label">Optional</span>
            <input type="date" name="dueDate" value={form.dueDate} onChange={updateField} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving && <span className="button-spinner" />}
              {saving ? "Saving..." : task ? "Save changes" : "Create task"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
