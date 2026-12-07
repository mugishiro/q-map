import { useMemo } from "react";
import { auth } from "../auth";
import { useI18n } from "../i18n";
import { LoginTreeDemo } from "./LoginTreeDemo";

type Props = {
    onLogin: () => void;
    authError?: string | null;
    error?: string | null;
    loading?: boolean;
};

const LoginScreen = ({ onLogin, authError, error, loading = false }: Props) => {
    const { t } = useI18n();
    const isConfigured = useMemo(() => auth.isConfigured(), []);
    const errors = [authError, error].filter(Boolean) as string[];

    return (
        <div className="login-shell">
            <div className="login-demo" aria-hidden="true">
                <div className="login-demo-frame">
                    <LoginTreeDemo />
                </div>
            </div>
            <div className="login-panel">
                <div className="login-card">
                    <div className="login-heading">
                        <h1 className="login-brand">QMap</h1>
                        <p className="login-description">{t("auth.description")}</p>
                    </div>
                    <button
                        className="btn solid login-primary"
                        onClick={onLogin}
                        disabled={!isConfigured || loading}
                    >
                        {loading ? t("auth.loggingIn") : t("auth.login")}
                    </button>
                    {errors.length > 0 && (
                        <div className="login-error">
                            {errors.map((message, index) => (
                                <div key={`${message}-${index}`}>{message}</div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LoginScreen;
