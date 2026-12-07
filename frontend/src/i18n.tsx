import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type Language = "ja" | "en";

const STORAGE_KEY = "qmap_lang";

const translations: Record<Language, Record<string, string>> = {
  ja: {
    "tree.zoomOut": "縮小",
    "tree.zoomIn": "拡大",
    "tree.fit": "全体",
    "tree.selected": "選択中の会話へ",
    "tree.list": "一覧",
    "tree.search": "会話を探す",
    "tree.collapse": "枝をたたむ（{count}件）",
    "tree.expand": "枝を開く（{count}件）",
    "tree.related": "関連する会話 {count}件",
    "tree.relatedTitle": "関連する会話",
    "error.apiLimit": "APIの利用上限に達しました。時間をおくか、利用状況を確認してください。",
    "action.retry": "再試行",
    "welcome.setupTitle": "APIキーが必要です",
    "welcome.setupBody": "使うサービスを選んで、APIキーを登録してください。",
    "welcome.startTitle": "最初の質問をどうぞ。",
    "welcome.startBody": "下の欄に質問を入力してください。\n途中から分岐するには、ツリーで会話を選びます。",
    "welcome.loadError": "設定を読み込めませんでした。",
    "welcome.checking": "設定を確認しています…",
    "llm.setupHelp": "モデル名は変更できます。保存した設定は、次の質問から使われます。",
    "llm.deleteKey": "APIキーを削除",
    "llm.deleteConfirm": "QMapに保存したAPIキーを削除しますか？\n会話の履歴は残ります。",
    "llm.confirmDelete": "削除する",
    "llm.cancelDelete": "キャンセル",
    "llm.noticeDeleted": "APIキーを削除しました。会話の履歴は残っています。",
    "llm.keepKey": "保存済みのキーを使う",
    "llm.getKey": "{provider}でAPIキーを取得",
    "error.apiCredits": "APIの残高が不足しています。利用するサービスの残高を確認してください。",
    "error.apiKeyInvalid": "APIキーを確認してください。選んだサービスのキーが必要です。",
    "error.apiKeyMissing": "APIキーを設定してください。",
    "error.model": "選んだサービスで使えるモデル名を確認してください。",
    "tree.help": "会話を選ぶと、そこから続きを質問できます。",
    "app.brand": "QMap",
    "app.errorPrefix": "エラー",
    "auth.label": "認証",
    "auth.login": "ログイン",
    "auth.description": "会話の途中で気になったことを、\n別の枝に分けて質問できます。\n元の会話も、いつでも読み返せます。",
    "auth.logout": "ログアウト",
    "action.delete": "削除",
    "auth.loggingIn": "認証中...",
    "banner.llmTitle": "APIキーが必要です",
    "banner.llmBody": "APIキーを設定すると、続きを質問できます。",
    "banner.llmOpen": "APIキーを設定",
    "banner.llmHint": "API設定は左下の「設定」から開けます。",
    "chat.askLater": "あとで聞く",
    "chat.ask": "聞く",
    "chat.askLaterAdd": "あとで聞くに追加",
    "chat.empty": "会話がありません",
    "chat.pending": "考え中…",
    "chat.selectionActions": "選択テキスト操作",
    "chat.send": "送信",
    "chat.thinking": "考え中…",
    "chat.placeholder": "わからないことをAIに質問する",
    "drawer.history": "履歴",
    "drawer.tree": "ツリー",
    "drawer.close": "閉じる",
    "grid.on": "On",
    "grid.off": "Off",
    "grid.label": "グリッド",
    "header.settings": "設定",
    "language.label": "言語",
    "language.ja": "日本語",
    "language.en": "English",
    "later.label": "後で聞く",
    "later.count": "{count} 件",
    "later.empty": "登録なし",
    "later.savedQuestion": "保存済みの質問",
    "layout.sidebarOpen": "サイドバーを開く",
    "layout.sidebarClose": "サイドバーを畳む",
    "layout.newChat": "新しいチャット",
    "llm.label": "API設定",
    "llm.unset": "未設定",
    "llm.saved": "保存済み: {value}",
    "llm.provider": "サービス",
    "llm.model": "モデル",
    "llm.apiKey": "API キー",
    "llm.save": "保存",
    "llm.close": "閉じる",
    "llm.exampleModel": "例: gpt-4o-mini",
    "llm.show": "表示",
    "llm.hide": "隠す",
    "llm.open": "設定を開く",
    "llm.openHeader": "設定を閉じる",
    "llm.helper": "使うサービスとAPIキーを設定してください。",
    "llm.savedNone": "なし",
    "llm.noticeSaved": "保存しました。",
    "menu.close": "閉じる",
    "menu.theme": "テーマ",
    "menu.logout": "ログアウト",
    "menu.llm": "API設定",
    "menu.unset": "未設定",
    "node.fallback": "ノード",
    "node.noTitle": "（無題）",
    "settings.open": "API設定",
    "settings.openClose": "API設定を閉じる",
    "theme.light": "Light",
    "theme.dark": "Dark",
    "theme.label": "テーマ",
    "token.save": "保存",
    "token.logout": "ログアウト",
    "token.login": "Cognitoでログイン",
    "token.helper":
      "認証済みJWTを貼り付けるか、Cognito Hosted UI でログインしてアクセストークンを取得します。",
    "token.missingConfig": "VITE_COGNITO_DOMAIN / VITE_COGNITO_CLIENT_ID が未設定です。",
    "topic.empty": "チャットがありません",
    "tree.empty": "会話を始めると、ここに枝が増えます。",
    "tree.listToggle": "ノード一覧を切り替える",
    "tree.listOpen": "一覧を開く",
    "tree.listClose": "一覧を閉じる",
    "tree.scroll": "横スクロール",
    "tree.scrollLeft": "左にスクロール",
    "tree.scrollRight": "右にスクロール",
    "path.label": "パス",
    "path.empty": "ノードを選択してください",
    "later.disallowUnderLater": "「あとで聞く」の下には追加できません。",
  },
  en: {
    "tree.zoomOut": "Zoom out",
    "tree.zoomIn": "Zoom in",
    "tree.fit": "Fit",
    "tree.selected": "Selected conversation",
    "tree.list": "List",
    "tree.search": "Find a conversation",
    "tree.collapse": "Collapse branch ({count})",
    "tree.expand": "Expand branch ({count})",
    "tree.related": "Related conversations ({count})",
    "tree.relatedTitle": "Related conversations",
    "error.apiLimit": "The API usage limit was reached. Try later or check your usage with the service.",
    "action.retry": "Retry",
    "welcome.setupTitle": "An API key is required",
    "welcome.setupBody": "Choose a service and add its API key.",
    "welcome.startTitle": "Start with a question.",
    "welcome.startBody": "Type your question below.\nTo branch, select an earlier conversation in the tree.",
    "welcome.loadError": "Could not load your settings.",
    "welcome.checking": "Checking settings…",
    "llm.setupHelp": "You can change the model name. Saved settings apply to your next question.",
    "llm.deleteKey": "Delete API key",
    "llm.deleteConfirm": "Delete the API key saved in QMap?\nYour conversation history will be kept.",
    "llm.confirmDelete": "Delete key",
    "llm.cancelDelete": "Cancel",
    "llm.noticeDeleted": "API key deleted. Your conversation history has been kept.",
    "llm.keepKey": "Keep the saved key",
    "llm.getKey": "Get a {provider} API key",
    "error.apiCredits": "Your API balance is empty. Check your balance with the selected service.",
    "error.apiKeyInvalid": "Check your API key. It must belong to the selected service.",
    "error.apiKeyMissing": "Set up an API key first.",
    "error.model": "Check that this model is available for the selected service.",
    "tree.help": "Select a conversation to continue from that point.",
    "app.brand": "QMap",
    "app.errorPrefix": "Error",
    "auth.label": "Auth",
    "auth.login": "Sign in",
    "auth.description": "Keep your conversations. Branch from any point to explore another question.",
    "auth.logout": "Sign out",
    "action.delete": "Delete",
    "auth.loggingIn": "Signing in...",
    "banner.llmTitle": "LLM setup is incomplete",
    "banner.llmBody": "Set up an API key to continue this conversation.",
    "banner.llmOpen": "Set up API key",
    "banner.llmHint": "API setup is in Settings at the bottom left.",
    "chat.askLater": "Ask later",
    "chat.ask": "Ask",
    "chat.askLaterAdd": "Add to Ask later",
    "chat.empty": "No conversation yet",
    "chat.pending": "Thinking...",
    "chat.selectionActions": "Selection actions",
    "chat.send": "Send",
    "chat.thinking": "Thinking...",
    "chat.placeholder": "Ask the AI what you want to know",
    "drawer.history": "History",
    "drawer.tree": "Tree",
    "drawer.close": "Close",
    "grid.on": "On",
    "grid.off": "Off",
    "grid.label": "Grid",
    "header.settings": "Settings",
    "language.label": "Language",
    "language.ja": "Japanese",
    "language.en": "English",
    "later.label": "Ask later",
    "later.count": "{count} items",
    "later.empty": "None",
    "later.savedQuestion": "Saved question",
    "layout.sidebarOpen": "Open sidebar",
    "layout.sidebarClose": "Collapse sidebar",
    "layout.newChat": "New chat",
    "llm.label": "API setup",
    "llm.unset": "Not set",
    "llm.saved": "Saved: {value}",
    "llm.provider": "Service",
    "llm.model": "Model",
    "llm.apiKey": "API key",
    "llm.save": "Save",
    "llm.close": "Close",
    "llm.exampleModel": "e.g. gpt-4o-mini",
    "llm.show": "Show",
    "llm.hide": "Hide",
    "llm.open": "Open settings",
    "llm.openHeader": "Close settings",
    "llm.helper": "Set provider/model/API key to enable chat.",
    "llm.savedNone": "None",
    "llm.noticeSaved": "Saved. This key will be used for chat.",
    "menu.close": "Close",
    "menu.theme": "Theme",
    "menu.logout": "Sign out",
    "menu.llm": "API setup",
    "menu.unset": "Not set",
    "node.fallback": "node",
    "node.noTitle": "(no title)",
    "settings.open": "LLM settings",
    "settings.openClose": "Close settings",
    "theme.light": "Light",
    "theme.dark": "Dark",
    "theme.label": "Theme",
    "token.save": "Save",
    "token.logout": "Sign out",
    "token.login": "Sign in with Cognito",
    "token.helper": "Paste a JWT or sign in via Cognito Hosted UI to get an access token.",
    "token.missingConfig": "VITE_COGNITO_DOMAIN / VITE_COGNITO_CLIENT_ID is not configured.",
    "topic.empty": "No chats yet",
    "tree.empty": "Your conversation branches will appear here.",
    "tree.listToggle": "Toggle node list",
    "tree.listOpen": "Open list",
    "tree.listClose": "Close list",
    "tree.scroll": "Horizontal scroll",
    "tree.scrollLeft": "Scroll left",
    "tree.scrollRight": "Scroll right",
    "path.label": "Path",
    "path.empty": "Select a node",
    "later.disallowUnderLater": "You cannot add under an Ask later node.",
  },
};

const format = (template: string, params?: Record<string, string | number>) => {
  if (!params) return template;
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replace(new RegExp(`\\{${key}\\}`, "g"), String(value)),
    template
  );
};

const getInitialLanguage = (): Language => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "ja" || stored === "en") return stored;
  return "ja";
};

type I18nContextValue = {
  language: Language;
  setLanguage: (next: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider = ({ children }: { children: React.ReactNode }) => {
  const [language, setLanguage] = useState<Language>(() => getInitialLanguage());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<I18nContextValue>(() => {
    return {
      language,
      setLanguage,
      t: (key, params) => {
        const dict = translations[language];
        const template = dict[key] ?? translations.ja[key] ?? key;
        return format(template, params);
      },
    };
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (ctx) return ctx;
  return {
    language: "ja" as Language,
    setLanguage: () => {},
    t: (key: string, params?: Record<string, string | number>) => {
      const template = translations.ja[key] ?? key;
      return format(template, params);
    },
  };
};
