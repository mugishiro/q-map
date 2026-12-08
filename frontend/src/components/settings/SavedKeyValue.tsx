import { useEffect, useRef, useState } from "react";
import { api } from "../../api";
import { apiErrorMessage } from "../../api-errors";
import { useI18n } from "../../i18n";
import type { SavedApiKey } from "../../types";

export function SavedKeyValue({ credential, disabled }: { credential: SavedApiKey; disabled: boolean }) {
  const { t } = useI18n();
  const [value, setValue] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const hide = () => { request.current?.abort(); request.current = null; setValue(null); setLoading(false); };
  useEffect(() => {
    const background = () => { if (document.hidden) hide(); };
    document.addEventListener("visibilitychange", background);
    return () => { request.current?.abort(); document.removeEventListener("visibilitychange", background); };
  }, []);
  const toggle = async () => {
    if (value !== null) { hide(); return; }
    const controller = new AbortController(); request.current = controller;
    setLoading(true); setError(null);
    try {
      const result = await api.revealApiKey(controller.signal, credential.id);
      if (!controller.signal.aborted) setValue(result.apiKey);
    } catch (e) { if (!controller.signal.aborted) setError(apiErrorMessage(e, t)); }
    finally { if (request.current === controller) { request.current = null; setLoading(false); } }
  };
  return <div className="settings-fields">
    <div className="settings-inline">
      <input className="input settings-key-value" aria-label={t("llm.registeredKey")} value={value ?? credential.apiKeyMasked} readOnly autoComplete="off" spellCheck={false} />
      <button className="btn ghost" disabled={disabled || loading} onClick={() => void toggle()} aria-label={t(value === null ? "llm.revealSavedKey" : "llm.hideSavedKey")} aria-pressed={value !== null}>{t(loading ? "llm.revealing" : value === null ? "llm.show" : "llm.hide")}</button>
    </div>
    {error && <p role="alert" className="settings-message error">{error}</p>}
  </div>;
}
