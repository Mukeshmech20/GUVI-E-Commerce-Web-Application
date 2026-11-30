import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const confirmBtn = useRef(null);
  const opener = useRef(null);

  const confirm = useCallback((opts) => new Promise((resolve) => {
    opener.current = document.activeElement;
    setDialog({ ...opts, resolve });
  }), []);
  const close = useCallback((result) => {
    setDialog((d) => { d?.resolve(result); return null; });
    opener.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    confirmBtn.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
      if (e.key === 'Tab') { // keep focus inside the dialog
        const nodes = document.querySelectorAll('.dialog button');
        if (!nodes.length) return;
        const first = nodes[0]; const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [dialog, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-desc">
            <h3 id="dlg-title">{dialog.title}</h3>
            <p id="dlg-desc" className="muted">{dialog.message}</p>
            <div className="actions">
              <button type="button" className="btn btn-secondary" onClick={() => close(false)}>{dialog.cancelText || 'Keep it'}</button>
              <button type="button" ref={confirmBtn} className={`btn ${dialog.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => close(true)}>{dialog.confirmText || 'Confirm'}</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmContext);
