import { useMemo, useState } from "react";
import { api } from "../../api";
import { useI18n } from "../../i18n";
import { llmProviders } from "../../llm-providers";
import { KeyForm } from "./KeyForm";
import { SavedKeyValue } from "./SavedKeyValue";
import { activeKeyId, settingsKeys } from "./settings-state";
import type { ApiSettingsController } from "./useApiSettings";

type View = { kind: "list" } | { kind: "add" } | { kind: "detail" | "edit" | "delete"; id: string };
export function ApiKeyManager({ controller, onFirstRegistered }: {
  controller: ApiSettingsController; onFirstRegistered: (id: string) => void;
}) {
  const { t } = useI18n();
  const { settings, busy, execute, clearFeedback } = controller;
  const keys = useMemo(() => settingsKeys(settings), [settings]);
  const [view, setView] = useState<View>(() => ({ kind: keys.length ? "list" : "add" }));
  const credential = "id" in view ? keys.find((key) => key.id === view.id) : undefined;
  const navigate = (next: View) => { clearFeedback(); setView(next); };

  if (view.kind === "add") return <div className="settings-fields">
    <h3 className="settings-view-title">{t("llm.registerKey")}</h3>
    <KeyForm keys={keys} busy={busy} onCancel={() => navigate({ kind: "list" })} onSubmit={async (draft) => {
      const result = await execute(() => api.addApiKey({ ...draft, apiKey: draft.apiKey!, activate: false }), "llm.registered");
      if (!result) return;
      if (!keys.length) onFirstRegistered(result.addedKeyId);
      else setView({ kind: "list" });
    }} />
  </div>;

  if (!credential || view.kind === "list") return <div className="settings-fields">
    <div className="settings-manager-toolbar"><button className="btn ghost" disabled={busy} onClick={() => navigate({ kind: "add" })}>{t("llm.registerKey")}</button></div>
    {!keys.length && <p className="settings-intro">{t("llm.noKey")}</p>}
    <ul className="settings-key-list">{keys.map((key) => <li key={key.id}>
      <button className="settings-key-row" disabled={busy} onClick={() => navigate({ kind: "detail", id: key.id })} aria-label={t("llm.keyDetails", { name: key.name })}>
        <span className="settings-key-name">{key.name}{key.id === activeKeyId(settings) && <span className="settings-key-status">{t("llm.inUse")}</span>}</span>
        <span className="settings-key-meta">{llmProviders[key.llmProvider].label}<span>{key.apiKeyMasked}</span></span>
        <span className="settings-key-chevron" aria-hidden="true">›</span>
      </button>
    </li>)}</ul>
  </div>;

  const back = <button className="settings-back" disabled={busy} onClick={() => navigate({ kind: "list" })}>‹ {t("llm.keyList")}</button>;
  if (view.kind === "edit") return <div className="settings-fields">
    {back}<h3 className="settings-view-title">{t("llm.edit")}</h3>
    <KeyForm credential={credential} keys={keys} busy={busy} onCancel={() => navigate({ kind: "detail", id: credential.id })} onSubmit={async (draft) => {
      const result = await execute(() => api.updateApiKey({ keyId: credential.id, name: draft.name, apiKey: draft.apiKey }), "llm.noticeSaved");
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
    <SavedKeyValue key={credential.id} credential={credential} disabled={busy} />
    <div className="settings-key-actions">
      <button className="btn ghost" disabled={busy} onClick={() => navigate({ kind: "edit", id: credential.id })}>{t("llm.edit")}</button>
      <button className="btn ghost" disabled={busy} onClick={() => navigate({ kind: "delete", id: credential.id })}>{t("action.delete")}</button>
    </div>
  </div>;
}
