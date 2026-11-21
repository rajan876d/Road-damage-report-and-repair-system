import DashboardIcon from "./DashboardIcon";

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div
      aria-labelledby="confirm-dialog-title"
      aria-modal="true"
      className="fixed inset-0 z-[1100] grid place-items-center bg-slate-950/45 p-4 backdrop-blur-sm"
      role="dialog"
    >
      <button
        aria-label="Close confirmation dialog"
        className="absolute inset-0 cursor-default"
        onClick={onCancel}
        type="button"
      />
      <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/20">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600">
            <DashboardIcon className="size-5" name="logout" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900" id="confirm-dialog-title">
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            className="min-h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            onClick={onCancel}
            type="button"
          >
            Stay signed in
          </button>
          <button
            className="min-h-10 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white transition hover:bg-rose-700"
            onClick={onConfirm}
            type="button"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
