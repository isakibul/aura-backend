"use client";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "CONFIRM",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onCancel}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
      />
      <div className="card-surface relative z-10 w-full max-w-md rounded-2xl p-6 space-y-5">
        <div>
          <div className="font-mono text-[11px] text-rose-400 mb-1">
            CONFIRM ACTION
          </div>
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            {description}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 font-mono text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            CANCEL
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="rounded-xl border border-rose-500/45 bg-rose-500/20 px-4 py-2 font-mono text-xs font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-40 cursor-pointer"
          >
            {loading ? "WORKING..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
