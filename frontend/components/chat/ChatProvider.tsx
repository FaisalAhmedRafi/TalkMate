"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PracticeTimer } from "@/components/PracticeTimer";
import { ModeLoading } from "@/components/mode/parts";
import { api, getToken, type Progress } from "@/lib/api";

type Patch = { language?: string; nativeLanguage?: string; level?: string };
type Ctx = { progress: Progress; updateSettings: (patch: Patch) => Promise<void> };
const ChatCtx = createContext<Ctx | null>(null);

export const useChat = () => {
  const c = useContext(ChatCtx);
  if (!c) throw new Error("useChat must be used inside ChatProvider");
  return c;
};

/** Gate for /chat: needs a login (Chat is free, no Premium needed) and loads language, level and native language once. */
export function ChatProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) { router.replace("/login"); return; }
    api.progress.get().then(setProgress).catch((e) => setError(e instanceof Error ? e.message : "Couldn't load your progress"));
  }, [router]);

  // Not optimistic: the Chat page reloads the chat when the target language changes, and the server must already know the new one by then.
  const updateSettings = useCallback(async (patch: Patch) => {
    setProgress(await api.progress.settings(patch));
  }, []);

  if (!progress) return <ModeLoading error={error} />;

  return (
    <ChatCtx.Provider value={{ progress, updateSettings }}>
      <div className="min-h-screen bg-canvas text-ink">
        <PracticeTimer onSnapshot={setProgress} />
        {children}
      </div>
    </ChatCtx.Provider>
  );
}
