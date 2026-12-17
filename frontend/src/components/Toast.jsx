import { CircleAlert, CircleCheck } from "lucide-react";
import { useEffect } from "react";
import { useApp } from "../lib/AppState.jsx";

export default function Toast() {
  const { toast, setToast } = useApp();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast, setToast]);

  return (
    <div className="toast-area" role="status">
      {toast && (
        <div key={toast.id} className={`toast ${toast.tone}`}>
          {toast.tone === "ok" ? <CircleCheck /> : <CircleAlert />} {toast.text}
        </div>
      )}
    </div>
  );
}
