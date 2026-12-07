import { useI18n } from "../i18n";

type Props = { needsSetup: boolean; onSetup: () => void };

export default function ChatWelcome({ needsSetup, onSetup }: Props) {
  const { t } = useI18n();
  return (
    <div className="chat-welcome">
      <h2>{t(needsSetup ? "welcome.setupTitle" : "welcome.startTitle")}</h2>
      <p>{t(needsSetup ? "welcome.setupBody" : "welcome.startBody")}</p>
      {needsSetup && <button className="btn solid" onClick={onSetup} type="button">{t("banner.llmOpen")}</button>}
    </div>
  );
}
