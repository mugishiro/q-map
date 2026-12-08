import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import type { SavedApiKey, UserSettings } from "../types";
import { useI18n } from "../i18n";
import { llmProviders, modelForProvider, type LlmProvider } from "../llm-providers";
import { apiErrorMessage } from "../api-errors";

// Accept older responses during deployment without losing the registered key.
export const settingsKeys = (settings: UserSettings | null): SavedApiKey[] => settings?.apiKeys ??
  (settings?.apiKeyMasked && settings.llmProvider ? [{ id: "legacy", name: llmProviders[settings.llmProvider].label,
    llmProvider: settings.llmProvider, model: settings.model || llmProviders[settings.llmProvider].model, apiKeyMasked: settings.apiKeyMasked }] : []);
const activeId = (settings: UserSettings | null) => settings?.activeApiKeyId !== undefined
  ? settings.activeApiKeyId : settings?.apiKeyMasked ? "legacy" : null;
type Props = {
  variant?: "panel" | "header"; embedded?: boolean; hideTheme?: boolean; showCloseButton?: boolean; noCard?: boolean;
  onSaved?: () => void; onChanged?: (settings: UserSettings) => void;
};

export default function SettingsPanel({ variant = "panel", embedded = false, showCloseButton = true, noCard = false, onSaved, onChanged }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [model, setModel] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newProvider, setNewProvider] = useState<LlmProvider>("openai");
  const [newKey, setNewKey] = useState("");
  const [showNewKey, setShowNewKey] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [replacement, setReplacement] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [revealed, setRevealed] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const request = useRef<AbortController | null>(null);
  const keys = settingsKeys(settings);
  const selected = keys.find((key) => key.id === selectedId);
  const current = keys.find((key) => key.id === activeId(settings));
  const unchanged = Boolean(current && current.id === selectedId && current.model === model.trim());
  const hideKey = () => { request.current?.abort(); request.current = null; setRevealed(null); setRevealing(false); };
  const resetManager = () => { hideKey(); setEditing(false); setReplacement(null); setConfirmDelete(false); };
  const accept = (result: UserSettings, preferred?: string, keepModel = false) => {
    const saved = settingsKeys(result);
    const next = saved.find((key) => key.id === preferred) ?? saved.find((key) => key.id === activeId(result)) ?? saved[0];
    setSettings(result); setSelectedId(next?.id ?? "");
    if (!keepModel || next?.id !== selectedId) setModel(next ? modelForProvider(next.llmProvider, next.model) : "");
    setAdding(saved.length === 0); resetManager();
  };
  const run = async (task: () => Promise<void>) => {
    hideKey(); setBusy(true); setError(null); setNotice(null);
    try { await task(); } catch (e) { setError(apiErrorMessage(e, t)); } finally { setBusy(false); }
  };
  const load = () => run(async () => { accept(await api.getSettings()); });
  useEffect(() => { if (open || embedded) void load(); }, [open, embedded]);
  useEffect(() => {
    const background = () => { if (document.hidden) hideKey(); };
    document.addEventListener("visibilitychange", background);
    return () => { request.current?.abort(); document.removeEventListener("visibilitychange", background); };
  }, []);
  const reveal = async () => {
    if (revealed !== null) { hideKey(); return; }
    if (!selected) return;
    const controller = new AbortController(); request.current = controller;
    setRevealing(true); setError(null);
    try {
      const result = await api.revealApiKey(controller.signal, selected.id);
      if (!controller.signal.aborted) setRevealed(result.apiKey);
    } catch (e) { if (!controller.signal.aborted) setError(apiErrorMessage(e, t)); }
    finally { if (request.current === controller) { request.current = null; setRevealing(false); } }
  };
  const useSelected = () => run(async () => {
    const result = await api.selectApiKey(selectedId, model.trim());
    accept(result, selectedId); onChanged?.(result); setNotice(t("llm.noticeSaved")); onSaved?.();
  });
  const add = () => run(async () => {
    const activate = !settings?.apiKeyMasked;
    const name = newName.trim() || `${llmProviders[newProvider].label} ${keys.filter((key) => key.llmProvider === newProvider).length + 1}`;
    const result = await api.addApiKey({ name, llmProvider: newProvider, apiKey: newKey.trim(), activate });
    accept(result, result.addedKeyId); setNewKey(""); setNewName(""); setShowNewKey(false);
    onChanged?.(result); setNotice(t("llm.keyAdded")); if (activate) onSaved?.();
  });
  const update = () => run(async () => {
    const result = await api.updateApiKey({ keyId: selectedId, name: editName.trim(), ...(replacement !== null ? { apiKey: replacement.trim() } : {}) });
    accept(result, selectedId, true); onChanged?.(result); setNotice(t("llm.noticeSaved"));
  });
  const remove = () => run(async () => {
    const result = await api.deleteApiKey(selectedId);
    accept(result); onChanged?.(result); setNotice(t("llm.noticeDeleted"));
  });
  const close = () => { hideKey(); setOpen(false); };

  const content = <div className="settings-panel">
    {!settings && !error && <p className="settings-intro">{t("welcome.checking")}</p>}
    {keys.length > 0 && !adding && <>
      <p className="settings-current">{current ? t("llm.current", { name: current.name, model: current.model }) : t("llm.noActiveKey")}</p>
      <label className="settings-field"><span className="settings-field-label">{t("llm.chooseKey")}</span>
        <select className="input" value={selectedId} disabled={busy} onChange={(event) => {
          const key = keys.find((item) => item.id === event.target.value)!;
          resetManager(); setSelectedId(key.id); setModel(modelForProvider(key.llmProvider, key.model)); setNotice(null);
        }}>{keys.map((key) => <option key={key.id} value={key.id}>{key.name} · {llmProviders[key.llmProvider].label} · {key.apiKeyMasked}</option>)}</select>
      </label>
      <label className="settings-field"><span className="settings-field-label">{t("llm.model")}</span><input className="input" value={model} disabled={busy} onChange={(event) => setModel(event.target.value)} /></label>
      <div className="settings-actions"><button className="btn solid" disabled={busy || !selected || !model.trim() || unchanged} onClick={() => void useSelected()}>{t(unchanged ? "llm.inUse" : "llm.useSettings")}</button></div>
      <p className="settings-intro">{t("llm.nextQuestion")}</p>
      {selected && <section className="settings-saved-key" aria-label={t("llm.registeredKey")}>
        <div className="settings-section-header"><strong>{selected.name}</strong><span className="settings-chip">{llmProviders[selected.llmProvider].label}</span></div>
        <div className="settings-inline">
          <input className="input settings-key-value" aria-label={t("llm.registeredKey")} value={revealed ?? selected.apiKeyMasked} readOnly autoComplete="off" spellCheck={false} />
          <button className="btn ghost" disabled={busy || revealing} onClick={() => void reveal()} aria-pressed={revealed !== null} aria-label={t(revealed === null ? "llm.revealSavedKey" : "llm.hideSavedKey")}>{t(revealing ? "llm.revealing" : revealed === null ? "llm.show" : "llm.hide")}</button>
        </div>
        {confirmDelete ? <div role="group" aria-label={t("llm.deleteKey")}>
          <p className="settings-intro">{t("llm.deleteNamedKey", { name: selected.name })}{selected.id === current?.id && <><br />{t("llm.deleteActiveKey")}</>}</p>
          <div className="settings-actions"><button className="btn ghost" disabled={busy} onClick={() => void remove()}>{t("llm.confirmDelete")}</button><button className="btn ghost" disabled={busy} onClick={() => setConfirmDelete(false)}>{t("llm.cancelDelete")}</button></div>
        </div> : editing ? <div className="settings-fields">
          <label className="settings-field"><span className="settings-field-label">{t("llm.keyName")}</span><input className="input" value={editName} maxLength={80} disabled={busy} onChange={(event) => setEditName(event.target.value)} /></label>
          {replacement === null ? <button className="btn ghost" disabled={busy} onClick={() => { hideKey(); setReplacement(""); }}>{t("llm.changeKey")}</button>
            : <label className="settings-field"><span className="settings-field-label">{t("llm.newKey")}</span><input className="input" type="password" autoComplete="off" spellCheck={false} placeholder={llmProviders[selected.llmProvider].keyPlaceholder} value={replacement} disabled={busy} onChange={(event) => setReplacement(event.target.value)} /></label>}
          <div className="settings-actions"><button className="btn solid" disabled={busy || !editName.trim() || replacement !== null && !replacement.trim()} onClick={() => void update()}>{t("llm.saveChanges")}</button><button className="btn ghost" disabled={busy} onClick={resetManager}>{t("llm.cancelDelete")}</button></div>
        </div> : <div className="settings-key-actions"><button className="btn ghost" disabled={busy} onClick={() => { hideKey(); setEditing(true); setEditName(selected.name); }}>{t("llm.editKey")}</button><button className="btn ghost" disabled={busy} onClick={() => { hideKey(); setConfirmDelete(true); }}>{t("llm.deleteKey")}</button></div>}
      </section>}
    </>}
    {settings && (adding ? <section className="settings-add-key" aria-label={t("llm.addKey")}>
      <strong>{t("llm.addKey")}</strong>
      <label className="settings-field"><span className="settings-field-label">{t("llm.keyName")}</span><input className="input" value={newName} maxLength={80} disabled={busy} placeholder={t("llm.keyNameExample")} onChange={(event) => setNewName(event.target.value)} /></label>
      <label className="settings-field"><span className="settings-field-label">{t("llm.provider")}</span><select className="input" value={newProvider} disabled={busy} onChange={(event) => { setNewProvider(event.target.value as LlmProvider); setNewKey(""); setShowNewKey(false); }}>{(Object.keys(llmProviders) as LlmProvider[]).map((provider) => <option key={provider} value={provider}>{llmProviders[provider].label}</option>)}</select></label>
      <label className="settings-field"><span className="settings-field-label">{t("llm.apiKey")}</span><div className="settings-inline"><input className="input" value={newKey} type={showNewKey ? "text" : "password"} autoComplete="off" spellCheck={false} placeholder={llmProviders[newProvider].keyPlaceholder} disabled={busy} onChange={(event) => setNewKey(event.target.value)} /><button className="btn ghost" onClick={() => setShowNewKey((value) => !value)} disabled={busy}>{t(showNewKey ? "llm.hide" : "llm.show")}</button></div></label>
      <a className="settings-key-link" href={llmProviders[newProvider].keysUrl} target="_blank" rel="noreferrer">{t("llm.getKey", { provider: llmProviders[newProvider].label })} ↗</a>
      <div className="settings-actions"><button className="btn solid" onClick={() => void add()} disabled={busy || !newKey.trim()}>{t(settings.apiKeyMasked ? "llm.add" : "llm.addAndUse")}</button>{keys.length > 0 && <button className="btn ghost" disabled={busy} onClick={() => { setAdding(false); setNewKey(""); setShowNewKey(false); }}>{t("llm.cancelDelete")}</button>}</div>
    </section> : <button className="btn ghost" disabled={busy} onClick={() => { hideKey(); setAdding(true); }}>{t("llm.addKey")}</button>)}
    {showCloseButton && !embedded && <button className="btn ghost" onClick={close} disabled={busy}>{t("llm.close")}</button>}
    {notice && <div className="settings-message success" role="status">{notice}</div>}
    {error && <div className="settings-message error" role="alert">{error}{!settings && <button className="btn ghost" onClick={() => void load()}>{t("action.retry")}</button>}</div>}
  </div>;
  if (embedded) return noCard ? content : <div className="card">{content}</div>;
  if (variant === "header") return <div className="settings-header"><button className="btn ghost" onClick={() => { hideKey(); setOpen(!open); }}>{t(open ? "settings.openClose" : "settings.open")}</button>{open && <div className="settings-popover card">{content}</div>}</div>;
  return open ? <div className="card">{content}</div> : <div className="card"><p>{t("llm.helper")}</p><button className="btn solid" onClick={() => setOpen(true)}>{t("llm.open")}</button></div>;
}
