import { useEffect, useRef, useState } from "react";
import { api } from "../../api";
import { apiErrorMessage } from "../../api-errors";
import { useI18n } from "../../i18n";
import type { UserSettings } from "../../types";

export function useApiSettings(onChanged?: (settings: UserSettings) => void) {
  const { t } = useI18n();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const mounted = useRef(false);
  const writing = useRef(false);
  const loadVersion = useRef(0);
  const changed = useRef(onChanged);
  changed.current = onChanged;

  const clearFeedback = () => { setError(null); setNotice(null); };
  const load = async () => {
    const version = ++loadVersion.current;
    setBusy(true); clearFeedback();
    try {
      const result = await api.getSettings();
      if (mounted.current && version === loadVersion.current) setSettings(result);
    } catch (e) {
      if (mounted.current && version === loadVersion.current) setError(apiErrorMessage(e, t));
    } finally {
      if (mounted.current && version === loadVersion.current) setBusy(false);
    }
  };
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => { mounted.current = false; loadVersion.current++; };
  }, []);

  async function execute<T extends UserSettings>(task: () => Promise<T>, success?: string): Promise<T | null> {
    if (writing.current) return null;
    writing.current = true;
    setBusy(true); clearFeedback();
    try {
      const result = await task();
      changed.current?.(result);
      if (!mounted.current) return null;
      setSettings(result); setNotice(success ? t(success) : null);
      return result;
    } catch (e) {
      if (mounted.current) setError(apiErrorMessage(e, t));
      return null;
    } finally {
      writing.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return { settings, busy, error, notice, load, execute, clearFeedback };
}

export type ApiSettingsController = ReturnType<typeof useApiSettings>;
