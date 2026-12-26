import { AlertTriangle } from "lucide-react";

export default function DeleteDialog({ task, onCancel, onConfirm, deleting }) {
  if (!task) return null;

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
        <div className="confirm-icon"><AlertTriangle size={22} /></div>
        <h2 id="delete-title">Delete this task?</h2>
        <p><strong>{task.title}</strong> will be permanently removed. This action can’t be undone.</p>
        <div className="modal-actions">
          <button type="button" className="button button-secondary" onClick={onCancel} disabled={deleting}>Cancel</button>
          <button type="button" className="button button-danger" onClick={onConfirm} disabled={deleting}>
            {deleting && <span className="button-spinner" />}
            {deleting ? "Deleting..." : "Delete task"}
          </button>
        </div>
      </section>
    </div>
  );
}
