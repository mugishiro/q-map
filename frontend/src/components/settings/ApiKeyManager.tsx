import { useMemo, useState } from "react";
import { api } from "../../api";
import { useI18n } from "../../i18n";
import { llmProviders, modelForProvider } from "../../llm-providers";
import { KeyForm } from "./KeyForm";
import { SavedKeyValue } from "./SavedKeyValue";
import { activeKeyId, settingsKeys } from "./settings-state";
import type { ApiSettingsController } from "./useApiSettings";

type View = { kind: "list" } | { kind: "add" } | { kind: "detail" | "edit" | "delete"; id: string };
export function ApiKeyManager({ controller }: { controller: ApiSettingsController }) {
  const { t } = useI18n();
  const { settings, busy, execute, clearFeedback } = controller;
  const keys = useMemo(() => settingsKeys(settings), [settings]);
  const [view, setView] = useState<View>({ kind: "list" });
  const activeId = activeKeyId(settings);
  const select = (id: string) => {
    const key = keys.find((item) => item.id === id);
    if (key && key.id !== activeId) void execute(() => api.selectApiKey(key.id, modelForProvider(key.llmProvider, key.model)));
  };
  const credential = "id" in view ? keys.find((key) => key.id === view.id) : undefined;
  const navigate = (next: View) => { clearFeedback(); setView(next); };

  if (view.kind === "add") return <div className="settings-fields">
    <h3 className="settings-view-title">{t("llm.registerKey")}</h3>
    <KeyForm keys={keys} busy={busy} onCancel={() => navigate({ kind: "list" })} onSubmit={async (draft) => {
      const result = await execute(() => api.addApiKey({ ...draft, apiKey: draft.apiKey!, activate: false }), "llm.registered");
      if (!result) return;
      setView({ kind: "list" });
    }} />
  </div>;

  if (!credential || view.kind === "list") return <div className="settings-fields">
    <div className="settings-manager-toolbar"><h3 className="settings-view-title">{t("llm.keyList")}</h3><button className="btn ghost" disabled={busy} onClick={() => navigate({ kind: "add" })}>＋ {t("llm.registerKey")}</button></div>
    {!keys.length && <p className="settings-intro">{t("llm.noKey")}</p>}
    {keys.length > 0 && <p className="settings-intro">{t(activeId ? "llm.keySelectionHelp" : "llm.noActiveKey")}</p>}
    <ul className="settings-key-list" role="radiogroup" aria-label={t("llm.chooseKey")} aria-busy={busy}>{keys.map((key, index) => <li key={key.id} className="settings-key-row" role="presentation">
      <button className="settings-key-select" role="radio" aria-checked={key.id === activeId} disabled={busy}
        tabIndex={key.id === (activeId ?? keys[0]?.id) ? 0 : -1} onClick={() => select(key.id)}
        onKeyDown={(event) => {
          if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === "Home" ? 0 : event.key === "End" ? keys.length - 1
            : (index + (["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : -1) + keys.length) % keys.length;
          const group = event.currentTarget.closest('[role="radiogroup"]');
          (group?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next])?.focus();
          select(keys[next].id);
        }}>
        <span className="settings-key-check" aria-hidden="true">{key.id === activeId ? "✓" : ""}</span>
        <span className="settings-key-summary">
          <span className="settings-key-name">{key.name}</span>
          <span className="settings-key-meta">{llmProviders[key.llmProvider].label} · {modelForProvider(key.llmProvider, key.model)}</span>
          <span className="settings-key-mask">{key.apiKeyMasked}</span>
        </span>
      </button>
      <button className="settings-key-details" disabled={busy} onClick={() => navigate({ kind: "detail", id: key.id })} aria-label={t("llm.keyDetails", { name: key.name })}>{t("llm.details")}</button>
    </li>)}</ul>
  </div>;

  const back = <button className="settings-back" disabled={busy} onClick={() => navigate({ kind: "list" })}>‹ {t("llm.keyList")}</button>;
  if (view.kind === "edit") return <div className="settings-fields">
    {back}<h3 className="settings-view-title">{t("llm.edit")}</h3>
    <KeyForm credential={credential} keys={keys} busy={busy} onCancel={() => navigate({ kind: "detail", id: credential.id })} onSubmit={async (draft) => {
      const result = await execute(() => api.updateApiKey({ keyId: credential.id, name: draft.name, apiKey: draft.apiKey, model: draft.model }), "llm.noticeSaved");
      if (result) setView({ kind: "detail", id: credential.id });
    }} />
  </div>;

  if (view.kind === "delete") return <div className="settings-fields">
    {back}<h3 className="settings-view-title">{t("llm.deleteKey")}</h3>
    <p className="settings-intro">{t("llm.deleteNamedKey", { name: credential.name })}</p>
    {credential.id === activeKeyId(settings) && <p className="settings-intro">{t("llm.deleteActiveKey")}</p>}
    <div className="settings-actions">
      <button className="btn danger" disabled={busy} onClick={async () => {
        const result = await execute(() => api.deleteApiKey(credential.id), "llm.noticeDeleted");
        if (result) setView({ kind: "list" });
      }}>{t("llm.confirmDelete")}</button>
      <button className="btn ghost" disabled={busy} onClick={() => navigate({ kind: "detail", id: credential.id })}>{t("llm.cancelDelete")}</button>
    </div>
  </div>;

  return <div className="settings-fields">
    {back}
    <div className="settings-section-header"><h3 className="settings-view-title">{credential.name}</h3><span className="settings-chip">{llmProviders[credential.llmProvider].label}</span></div>
    <p className="settings-intro">{t("llm.model")}：{modelForProvider(credential.llmProvider, credential.model)}</p>
    <SavedKeyValue key={credential.id} credential={credential} disabled={busy} />
    <div className="settings-key-actions">
      <button className="btn ghost" disabled={busy} onClick={() => navigate({ kind: "edit", id: credential.id })}>{t("llm.edit")}</button>
      <button className="btn ghost" disabled={busy} onClick={() => navigate({ kind: "delete", id: credential.id })}>{t("action.delete")}</button>
    </div>
  </div>;
}
