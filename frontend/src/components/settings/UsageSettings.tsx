import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api";
import { useI18n } from "../../i18n";
import { llmProviders, modelForProvider } from "../../llm-providers";
import { activeKeyId, settingsKeys } from "./settings-state";
import type { ApiSettingsController } from "./useApiSettings";

type Props = { controller: ApiSettingsController; onManage: () => void; onApplied?: () => void; preferredKeyId?: string };
export function UsageSettings({ controller, onManage, onApplied, preferredKeyId }: Props) {
  const { t } = useI18n();
  const { settings, busy, execute } = controller;
  const keys = useMemo(() => settingsKeys(settings), [settings]);
  const current = keys.find((key) => key.id === activeKeyId(settings));
  const preferred = useRef<string>();
  const [draft, setDraft] = useState(() => {
    const key = current ?? keys[0];
    return { keyId: key?.id ?? "", model: key ? modelForProvider(key.llmProvider, key.model) : "" };
  });
  useEffect(() => {
    if (preferredKeyId && preferred.current !== preferredKeyId) {
      const key = keys.find((item) => item.id === preferredKeyId);
      if (key) {
        preferred.current = preferredKeyId;
        setDraft({ keyId: key.id, model: modelForProvider(key.llmProvider, key.model) });
        return;
      }
    }
    setDraft((previous) => {
      if (keys.some((key) => key.id === previous.keyId)) return previous;
      const key = current ?? keys[0];
      return { keyId: key?.id ?? "", model: key ? modelForProvider(key.llmProvider, key.model) : "" };
    });
  }, [keys, current, preferredKeyId]);
  const unchanged = current?.id === draft.keyId && current.model === draft.model.trim();
  const apply = async () => {
    const result = await execute(() => api.selectApiKey(draft.keyId, draft.model.trim()), "llm.applied");
    if (result) onApplied?.();
  };
  if (!keys.length) return <div className="settings-fields">
    <p className="settings-intro">{t("llm.registerFirst")}</p>
    <button className="btn solid" onClick={onManage}>{t("llm.registerKey")}</button>
  </div>;
  return <div className="settings-fields">
    <label className="settings-field">
      <span className="settings-field-label">{t("llm.apiKey")}</span>
      <select className="input" value={draft.keyId} disabled={busy} onChange={(event) => {
        const key = keys.find((item) => item.id === event.target.value)!;
        setDraft({ keyId: key.id, model: modelForProvider(key.llmProvider, key.model) });
        controller.clearFeedback();
      }}>{keys.map((key) => <option key={key.id} value={key.id}>{key.name} · {llmProviders[key.llmProvider].label}</option>)}</select>
    </label>
    <label className="settings-field">
      <span className="settings-field-label">{t("llm.model")}</span>
      <input className="input" value={draft.model} maxLength={200} disabled={busy} onChange={(event) => {
        setDraft({ ...draft, model: event.target.value }); controller.clearFeedback();
      }} />
    </label>
    <p className="settings-intro">{t("llm.nextQuestion")}</p>
    <div className="settings-actions">
      <button className="btn solid" disabled={busy || !draft.keyId || !draft.model.trim() || unchanged} onClick={() => void apply()}>{t("llm.apply")}</button>
    </div>
  </div>;
}
