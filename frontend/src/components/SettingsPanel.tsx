import { useState } from "react";
import { useI18n } from "../i18n";
import type { UserSettings } from "../types";
import { ApiKeyManager } from "./settings/ApiKeyManager";
import { useApiSettings } from "./settings/useApiSettings";

type Props = {
  variant?: "panel" | "header";
  embedded?: boolean;
  showCloseButton?: boolean;
  noCard?: boolean;
  onChanged?: (settings: UserSettings) => void;
};
function SettingsEditor({ onChanged }: Pick<Props, "onChanged">) {
  const { t } = useI18n();
  const controller = useApiSettings(onChanged);

  if (!controller.settings) return <div className="settings-panel">
    {controller.error ? <div role="alert" className="settings-message error">
      {controller.error}<button className="btn ghost" onClick={() => void controller.load()} disabled={controller.busy}>{t("action.retry")}</button>
    </div> : <p className="settings-intro">{t("welcome.checking")}</p>}
  </div>;

  return <div className="settings-panel">
    <ApiKeyManager controller={controller} />
    {controller.notice && <div className="settings-message success" role="status">{controller.notice}</div>}
    {controller.error && <div className="settings-message error" role="alert">{controller.error}</div>}
  </div>;
}

export default function SettingsPanel({ variant = "panel", embedded = false, showCloseButton = true, noCard = false, onChanged }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (embedded) return noCard ? <SettingsEditor onChanged={onChanged} />
    : <div className="card"><SettingsEditor onChanged={onChanged} /></div>;
  const editor = <>
    <SettingsEditor onChanged={onChanged} />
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
