import { useId, useState } from "react";
import { useI18n } from "../i18n";
import type { UserSettings } from "../types";
import { ApiKeyManager } from "./settings/ApiKeyManager";
import { settingsKeys } from "./settings/settings-state";
import { UsageSettings } from "./settings/UsageSettings";
import { useApiSettings } from "./settings/useApiSettings";

type Props = {
  variant?: "panel" | "header";
  embedded?: boolean;
  showCloseButton?: boolean;
  noCard?: boolean;
  onSaved?: () => void;
  onChanged?: (settings: UserSettings) => void;
};
type Section = "usage" | "keys";

function SettingsEditor({ onSaved, onChanged }: Pick<Props, "onSaved" | "onChanged">) {
  const { t } = useI18n();
  const controller = useApiSettings(onChanged);
  const [section, setSection] = useState<Section | null>(null);
  const [preferredKeyId, setPreferredKeyId] = useState<string>();
  const id = useId();
  const active = section ?? (settingsKeys(controller.settings).length ? "usage" : "keys");
  const navigate = (next: Section) => { controller.clearFeedback(); setSection(next); };

  if (!controller.settings) return <div className="settings-panel">
    {controller.error ? <div role="alert" className="settings-message error">
      {controller.error}<button className="btn ghost" onClick={() => void controller.load()} disabled={controller.busy}>{t("action.retry")}</button>
    </div> : <p className="settings-intro">{t("welcome.checking")}</p>}
  </div>;

  return <div className="settings-panel">
    <div className="settings-tabs" role="tablist" aria-label={t("llm.label")}>
      {(["usage", "keys"] as const).map((tab) => <button key={tab} type="button" role="tab"
        id={`${id}-${tab}-tab`} aria-controls={`${id}-${tab}-panel`} aria-selected={active === tab}
        tabIndex={active === tab ? 0 : -1} disabled={controller.busy} onClick={() => navigate(tab)}
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === "Home" ? "usage" : event.key === "End" ? "keys" : tab === "usage" ? "keys" : "usage";
          navigate(next); document.getElementById(`${id}-${next}-tab`)?.focus();
        }}>{t(tab === "usage" ? "llm.usageTab" : "llm.keysTab")}</button>)}
    </div>
    <div role="tabpanel" id={`${id}-usage-panel`} aria-labelledby={`${id}-usage-tab`} hidden={active !== "usage"}>
      <UsageSettings controller={controller} preferredKeyId={preferredKeyId} onManage={() => navigate("keys")} onApplied={onSaved} />
    </div>
    <div role="tabpanel" id={`${id}-keys-panel`} aria-labelledby={`${id}-keys-tab`} hidden={active !== "keys"}>
      {active === "keys" && <ApiKeyManager controller={controller} onFirstRegistered={(keyId) => {
        setPreferredKeyId(keyId); setSection("usage");
      }} />}
    </div>
    {controller.notice && <div className="settings-message success" role="status">{controller.notice}</div>}
    {controller.error && <div className="settings-message error" role="alert">{controller.error}</div>}
  </div>;
}

export default function SettingsPanel({ variant = "panel", embedded = false, showCloseButton = true, noCard = false, onSaved, onChanged }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (embedded) return noCard ? <SettingsEditor onSaved={onSaved} onChanged={onChanged} />
    : <div className="card"><SettingsEditor onSaved={onSaved} onChanged={onChanged} /></div>;
  const editor = <>
    <SettingsEditor onSaved={onSaved} onChanged={onChanged} />
    {showCloseButton && <button className="btn ghost" onClick={() => setOpen(false)}>{t("llm.close")}</button>}
  </>;
  if (variant === "header") return <div className="settings-header">
    <button className="btn ghost" onClick={() => setOpen(!open)}>{t(open ? "settings.openClose" : "settings.open")}</button>
    {open && <div className="settings-popover card">{editor}</div>}
  </div>;
  return open ? <div className="card">{editor}</div> : <div className="card">
    <p>{t("llm.helper")}</p><button className="btn solid" onClick={() => setOpen(true)}>{t("llm.open")}</button>
  </div>;
}
