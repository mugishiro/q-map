import { useState } from "react";
import { useI18n } from "../../i18n";
import { llmProviders, modelForProvider, type LlmProvider } from "../../llm-providers";
import type { SavedApiKey } from "../../types";
import { nextKeyName } from "./settings-state";

type KeyDraft = { name: string; llmProvider: LlmProvider; model: string; apiKey?: string };
type Props = { credential?: SavedApiKey; keys: SavedApiKey[]; busy: boolean;
  onSubmit: (draft: KeyDraft) => Promise<void>; onCancel: () => void };

function KeyInput({ value, onChange, placeholder, disabled }: {
  value: string; onChange: (value: string) => void; placeholder: string; disabled: boolean;
}) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return <div className="settings-inline">
    <input className="input" type={visible ? "text" : "password"} value={value} placeholder={placeholder}
      autoComplete="off" spellCheck={false} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    <button type="button" className="btn ghost" disabled={disabled} aria-pressed={visible} onClick={() => setVisible(!visible)}>{t(visible ? "llm.hide" : "llm.show")}</button>
  </div>;
}

export function KeyForm({ credential, keys, busy, onSubmit, onCancel }: Props) {
  const { t } = useI18n();
  const [name, setName] = useState(credential?.name ?? "");
  const [provider, setProvider] = useState<LlmProvider>(credential?.llmProvider ?? "openai");
  const [model, setModel] = useState(() => modelForProvider(credential?.llmProvider ?? "openai", credential?.model));
  const [secret, setSecret] = useState<string | null>(credential ? null : "");
  const required = !credential || secret !== null;
  const valid = Boolean(model.trim()) && (!credential || Boolean(name.trim())) && (!required || Boolean(secret?.trim()));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !valid) return;
    void onSubmit({ name: name.trim() || nextKeyName(keys, provider), llmProvider: provider, model: model.trim(),
      ...(secret !== null ? { apiKey: secret.trim() } : {}) });
  };
  return <form className="settings-fields" onSubmit={submit}>
    <label className="settings-field">
      <span className="settings-field-label">{t("llm.keyName")}</span>
      <input className="input" value={name} maxLength={80} disabled={busy} placeholder={t("llm.keyNameExample")} onChange={(event) => setName(event.target.value)} />
    </label>
    {credential ? <p className="settings-intro">{llmProviders[provider].label}</p> : <label className="settings-field">
      <span className="settings-field-label">{t("llm.provider")}</span>
      <select className="input" value={provider} disabled={busy} onChange={(event) => {
        const next = event.target.value as LlmProvider;
        setProvider(next); setModel(llmProviders[next].model); setSecret("");
      }}>{(Object.keys(llmProviders) as LlmProvider[]).map((id) => <option key={id} value={id}>{llmProviders[id].label}</option>)}</select>
    </label>}
    <label className="settings-field">
      <span className="settings-field-label">{t("llm.model")}</span>
      <input className="input" value={model} maxLength={200} disabled={busy} onChange={(event) => setModel(event.target.value)} />
    </label>
    {secret === null ? <button type="button" className="btn ghost" disabled={busy} onClick={() => setSecret("")}>{t("llm.replaceKey")}</button> : <label className="settings-field">
      <span className="settings-field-label">{t(credential ? "llm.newKey" : "llm.apiKey")}</span>
      <KeyInput key={provider} value={secret} onChange={setSecret} placeholder={llmProviders[provider].keyPlaceholder} disabled={busy} />
    </label>}
    {!credential && <a className="settings-key-link" href={llmProviders[provider].keysUrl} target="_blank" rel="noreferrer">{t("llm.getKey", { provider: llmProviders[provider].label })} ↗</a>}
    <div className="settings-actions">
      <button type="submit" className="btn solid" disabled={busy || !valid}>{t(credential ? "llm.saveChanges" : "llm.register")}</button>
      <button type="button" className="btn ghost" disabled={busy} onClick={onCancel}>{t("llm.cancelDelete")}</button>
    </div>
  </form>;
}
