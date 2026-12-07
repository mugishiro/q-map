import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { UserSettings } from "../types";
import { useI18n } from "../i18n";
import { llmProviders, modelForProvider, type LlmProvider } from "../llm-providers";
import { apiErrorMessage } from "../api-errors";

const mask = (value: string | null) => {
  if (!value) return null;
  if (value.length <= 6) return "******";
  return `${value.slice(0, 4)}****${value.slice(-2)}`;
};


type Props = {
  variant?: "panel" | "header";
  embedded?: boolean;
  hideTheme?: boolean;
  showCloseButton?: boolean;
  noCard?: boolean;
  onSaved?: () => void;
  onKeyDeleted?: () => void;
};

const SettingsPanel = ({
  variant = "panel",
  embedded = false,
  showCloseButton = true,
  noCard = false,
  onSaved,
  onKeyDeleted,
}: Props) => {
  const { t } = useI18n();
  const isHeader = variant === "header";
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [form, setForm] = useState<{ llmProvider: LlmProvider; model: string; apiKey: string }>({
    llmProvider: "openai",
    model: llmProviders.openai.model,
    apiKey: "",
  });
  const [currentMasked, setCurrentMasked] = useState<string | null>(null);
  const [savedProvider, setSavedProvider] = useState<LlmProvider | null>(null);
  const [loaded, setLoaded] = useState(false);
  const drafts = useRef<Partial<Record<LlmProvider, { model: string; apiKey: string }>>>({});
  const provider = llmProviders[form.llmProvider];
  const hasSavedKey = Boolean(currentMasked && savedProvider === form.llmProvider);
  const changeProvider = (next: LlmProvider) => {
    drafts.current[form.llmProvider] = { model: form.model, apiKey: form.apiKey };
    setForm({ llmProvider: next, ...(drafts.current[next] ?? { model: llmProviders[next].model, apiKey: "" }) });
    setShowApiKey(false);
    setConfirmDelete(false);
    setNotice(null);
    setError(null);
  };

  const loadSettings = async () => {
    setLoading(true);
    setLoaded(false);
    setError(null);
    setNotice(null);
    setConfirmDelete(false);
    try {
      const res: UserSettings = await api.getSettings();
      const llmProvider = res.llmProvider ?? "openai";
      setForm({ llmProvider, model: modelForProvider(llmProvider, res.model), apiKey: "" });
      drafts.current = {};
      setSavedProvider(res.llmProvider);
      setCurrentMasked(res.apiKeyMasked || null);
      setLoaded(true);
    } catch (e) {
      setError(apiErrorMessage(e, t));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open || embedded) void loadSettings();
  }, [open, embedded]);

  const save = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await api.saveSettings({
        llmProvider: form.llmProvider,
        model: form.model.trim(),
        apiKey: form.apiKey.trim(),
      });
      setSavedProvider(form.llmProvider);
      setCurrentMasked(saved.apiKeyMasked || mask(form.apiKey) || currentMasked);
      drafts.current = {};
      setConfirmDelete(false);
      setNotice(t("llm.noticeSaved"));
      setForm((f) => ({ ...f, apiKey: "" }));
      onSaved?.();
    } catch (e) {
      setError(apiErrorMessage(e, t));
    } finally {
      setLoading(false);
    }
  };

  const deleteKey = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const saved = await api.deleteApiKey();
      const llmProvider = saved.llmProvider ?? "openai";
      setForm({ llmProvider, model: modelForProvider(llmProvider, saved.model), apiKey: "" });
      setSavedProvider(saved.llmProvider);
      setCurrentMasked(null);
      drafts.current = {};
      setShowApiKey(false);
      setConfirmDelete(false);
      setNotice(t("llm.noticeDeleted"));
      onKeyDeleted?.();
    } catch (e) {
      setError(apiErrorMessage(e, t));
    } finally {
      setLoading(false);
    }
  };

  const llmSection = (
    <div className="settings-panel">
      {!embedded && <div className="settings-section-header">
        <span className="label">{t("llm.label")}</span>
        {hasSavedKey && (
          <span className="settings-chip">
            {t("llm.saved", { value: currentMasked ?? "" })}
          </span>
        )}
      </div>}
      <p className="settings-intro">{t("llm.setupHelp")}</p>
      <div className="settings-fields">
        <label className="settings-field">
          <span className="settings-field-label">{t("llm.provider")}</span>
          <select
            className="input"
            value={form.llmProvider}
            disabled={loading || !loaded}
            onChange={(e) => changeProvider(e.target.value as LlmProvider)}
          >
            {(Object.keys(llmProviders) as LlmProvider[]).map((value) => (
              <option key={value} value={value}>{llmProviders[value].label}</option>
            ))}
          </select>
        </label>
        <label className="settings-field">
          <span className="settings-field-label">{t("llm.model")}</span>
          <input
            className="input"
            placeholder={provider.model}
            disabled={loading || !loaded}
            value={form.model}
            onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
          />
        </label>
        <label className="settings-field">
          <span className="settings-field-label">{t("llm.apiKey")}</span>
          <div className="settings-inline">
            <input
              className="input"
              placeholder={hasSavedKey ? t("llm.keepKey") : provider.keyPlaceholder}
              autoComplete="off"
              disabled={loading || !loaded}
              type={showApiKey ? "text" : "password"}
              value={form.apiKey}
              onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
            />
            <button className="btn ghost" onClick={() => setShowApiKey((v) => !v)}>
              {showApiKey ? t("llm.hide") : t("llm.show")}
            </button>
          </div>
          <a className="settings-key-link" href={provider.keysUrl} target="_blank" rel="noreferrer">{t("llm.getKey", { provider: provider.label })} ↗</a>
        </label>
      </div>
      <div className="settings-actions">
        <button className="btn solid" onClick={save} disabled={loading || !loaded || !form.model.trim() || (!form.apiKey.trim() && !hasSavedKey)}>
          {t("llm.save")}
        </button>
        {showCloseButton && (
          <button className="btn ghost" onClick={() => setOpen(false)} disabled={loading}>
            {t("llm.close")}
          </button>
        )}
      </div>
      {hasSavedKey && <div className="settings-key-delete">
        {confirmDelete ? <div role="group" aria-label={t("llm.deleteKey")}>
          <p className="settings-intro" style={{ whiteSpace: "pre-line" }}>{t("llm.deleteConfirm")}</p>
          <div className="settings-actions">
            <button className="btn ghost" onClick={() => void deleteKey()} disabled={loading}>{t("llm.confirmDelete")}</button>
            <button className="btn ghost" onClick={() => setConfirmDelete(false)} disabled={loading}>{t("llm.cancelDelete")}</button>
          </div>
        </div> : <button className="btn ghost" onClick={() => setConfirmDelete(true)} disabled={loading || !loaded}>{t("llm.deleteKey")}</button>}
      </div>}
      {notice && <div className="settings-message success" role="status">{notice}</div>}
      {error && <div className="settings-message error">{error}{!loaded && <button className="btn ghost" onClick={() => void loadSettings()}>{t("action.retry")}</button>}</div>}
    </div>
  );

  const formContent = <div className="stack gap-m">{llmSection}</div>;

  if (embedded) {
    return noCard ? <div>{formContent}</div> : <div className="card">{formContent}</div>;
  }

  if (isHeader) {
    return (
      <div className="settings-header">
        <button className="btn ghost" onClick={() => setOpen((v) => !v)}>
          {open ? t("settings.openClose") : t("settings.open")}
        </button>
        {open && <div className="settings-popover card">{formContent}</div>}
      </div>
    );
  }

  if (!open) {
    return (
      <div className="card">
        <div className="stack gap-xs">
          <div className="label">{t("llm.label")}</div>
          <div>{t("llm.helper")}</div>
          <div className="helper-inline">
            {t("llm.saved", { value: currentMasked || t("llm.savedNone") })}
          </div>
          <button className="btn solid" onClick={() => setOpen(true)}>
            {t("llm.open")}
          </button>
        </div>
      </div>
    );
  }

  return <div className="card">{formContent}</div>;
};

export default SettingsPanel;
