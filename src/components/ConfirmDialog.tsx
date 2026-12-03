export default function ConfirmDialog({ open, title, onCancel, onConfirm }:
  { open: boolean; title: string; onCancel: () => void; onConfirm: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded p-4 w-80">
        <p className="mb-4">{title}</p>
        <div className="flex justify-end gap-2">
          <button className="btn" onClick={onCancel}>Ghairi</button>
          <button className="btn-danger" onClick={onConfirm}>Ndiyo</button>
        </div>
      </div>
    </div>
  );
}