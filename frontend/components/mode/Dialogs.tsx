"use client";
import { useEffect, useState, type ReactNode } from "react";
import { History, Trash2 } from "lucide-react";
import { ErrorText, Modal } from "@/components/Modal";
import { LANGUAGE_OPTIONS, LEVEL_OPTIONS, Picker, PickerField } from "@/components/account/SettingsView";
import type { Progress } from "@/lib/api";
import { SPEEDS, TUTORS, tutorImg } from "@/lib/chat";
import { MAIN_BTN, Preparing, QUIET_BTN } from "./parts";

// The pop-ups Chat and Call have in common. "what" is the word used in the texts.
type What = "chat" | "call";
const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** "Pick your personal AI tutor": a card per tutor and a Save button. */
export function TutorPicker({ current, onSave, onClose, what }: { current: string; onSave: (id: string) => void; onClose: () => void; what: What }) {
  const [picked, setPicked] = useState(current);
  return (
    <Modal onClose={onClose} label="Pick your personal AI tutor" wide>
      <h2 className="text-balance pr-10 text-2xl font-extrabold leading-tight">Pick your personal AI tutor</h2>
      <p className="mt-2 text-muted">They answer you in every {what} from now on.</p>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TUTORS.map((t) => (
          <li key={t.id}>
            <button onClick={() => setPicked(t.id)} aria-pressed={picked === t.id} className={`lift bubble tail-bl block w-full overflow-hidden text-left ${picked === t.id ? "bg-mint text-night" : "bg-surface-2 hover:bg-surface-3"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.img} alt="" className="aspect-square w-full bg-canvas object-cover" />
              <span className="block px-4 py-3 font-display text-lg font-extrabold leading-none">{t.id}</span>
            </button>
          </li>
        ))}
      </ul>
      <button onClick={() => onSave(picked)} className={`${MAIN_BTN} mt-6 w-full`}>Save</button>
    </Modal>
  );
}

type Item = { id: string; title: string; tutor: string; updatedAt: string };

/** The earlier conversations to open or delete, or an empty state with a button to start a new one. */
export function HistoryDialog<T extends Item>({ what, load, remove, detail, onOpen, onNew, onClose }: {
  what: What; load: () => Promise<T[]>; remove: (id: string) => Promise<unknown>; detail: (x: T) => string; onOpen: (id: string) => void; onNew: () => void; onClose: () => void;
}) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const label = what === "chat" ? "Chat history" : "Call history";

  useEffect(() => {
    load().then(setItems).catch((e) => setError(e instanceof Error ? e.message : `Couldn't load your ${what}s`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drop = async (id: string) => {
    if (!window.confirm(`Delete this ${what}? This can't be undone.`)) return;
    try { await remove(id); setItems((c) => c?.filter((x) => x.id !== id) ?? c); }
    catch (e) { setError(e instanceof Error ? e.message : `Couldn't delete this ${what}`); }
  };

  return (
    <Modal onClose={onClose} label={label}>
      <h2 className="pr-10 text-2xl font-extrabold">{label}</h2>
      <ErrorText text={error} />
      {!items && !error && <div className="flex py-14"><Preparing text="Loading…" /></div>}
      {items?.length === 0 && (
        <>
          <span aria-hidden="true" className="bubble tail-bl mt-6 grid h-20 w-20 place-items-center bg-surface-2"><History size={34} /></span>
          <p className="mt-5 leading-relaxed text-muted">Nothing here yet. When you start a new {what}, the one before it is kept here.</p>
          <button onClick={onNew} className={`${MAIN_BTN} mt-6 w-full`}>Start a new {what}</button>
        </>
      )}
      {!!items?.length && (
        <ul className="mt-5 max-h-[60vh] space-y-2 overflow-y-auto">
          {items.map((c) => (
            <li key={c.id} className="flex items-center gap-1 rounded-2xl bg-surface-2 pr-2 transition-colors hover:bg-surface-3">
              <button onClick={() => onOpen(c.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={tutorImg(c.tutor)} alt="" className="h-12 w-12 shrink-0 rounded-full bg-canvas object-cover" />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{c.title || `New ${what}`}</span>
                  <span className="mt-0.5 block text-sm text-muted">{c.tutor}, {detail(c)}, {when(c.updatedAt)}</span>
                </span>
              </button>
              <button onClick={() => drop(c.id)} aria-label={`Delete this ${what}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-danger hover:text-canvas"><Trash2 size={18} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

/** Asked before an open conversation is replaced by a new one. */
export function ConfirmNew({ what, onYes, onCancel }: { what: What; onYes: () => void; onCancel: () => void }) {
  return (
    <Modal onClose={onCancel} label={`Start a new ${what}`}>
      <h2 className="text-balance pr-10 text-2xl font-extrabold leading-tight">Start a new {what}?</h2>
      <p className="mt-3 leading-relaxed text-muted">Your current {what === "chat" ? "conversation" : "call"} moves to your {what} history. You can open it again at any time.</p>
      <div className="mt-6 flex flex-wrap gap-3 [&>*]:flex-1">
        <button onClick={onCancel} className={QUIET_BTN}>Cancel</button>
        <button onClick={onYes} className={MAIN_BTN}>Start new</button>
      </div>
    </Modal>
  );
}

type Patch = { language?: string; nativeLanguage?: string; level?: string };

/** The settings pop-up: the three language pickers, then what the mode adds, then the voice speed. */
export function TalkSettings({ progress, speed, onSpeed, onSettings, onClose, children }: {
  progress: Progress; speed: number; onSpeed: (v: number) => void; onSettings: (patch: Patch) => Promise<void>; onClose: () => void; children?: ReactNode;
}) {
  const [open, setOpen] = useState<"native" | "target" | "level" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const find = (list: typeof LANGUAGE_OPTIONS, v: string) => list.find((o) => o.value === v) ?? list[0];
  const save = (patch: Patch) => { setOpen(null); setError(null); onSettings(patch).catch((e) => setError(e instanceof Error ? e.message : "Couldn't save")); };

  return (
    <>
      <Modal onClose={onClose} label="Settings">
        <h2 className="pr-10 text-2xl font-extrabold">Settings</h2>
        <ErrorText text={error} />
        <div className="mt-5 space-y-5">
          <PickerField label="Choose translation language" option={find(LANGUAGE_OPTIONS, progress.nativeLanguage)} onOpen={() => setOpen("native")} />
          <PickerField label="Choose target language" option={find(LANGUAGE_OPTIONS, progress.language)} onOpen={() => setOpen("target")} />
          <PickerField label="Change your target language level" option={find(LEVEL_OPTIONS, progress.level)} onOpen={() => setOpen("level")} />
          {children}
          <div>
            <p className="flex justify-between text-sm font-semibold"><span>Voice speed</span><span className="tabular-nums">{SPEEDS[speed]}x</span></p>
            <input type="range" min={0} max={SPEEDS.length - 1} step={1} value={speed} aria-label="Voice speed" aria-valuetext={`${SPEEDS[speed]}x`}
              onChange={(e) => onSpeed(Number(e.target.value))} className="mt-3 h-6 w-full cursor-pointer accent-sun light:accent-brand-600" />
            <p aria-hidden="true" className="flex justify-between text-xs text-muted"><span>Slow</span><span>Fast</span></p>
          </div>
        </div>
      </Modal>

      {open === "native" && <Picker title="Choose translation language" options={LANGUAGE_OPTIONS} current={progress.nativeLanguage} searchable
        onSave={(v) => save({ nativeLanguage: v })} onClose={() => setOpen(null)} />}
      {open === "target" && <Picker title="Choose target language" options={LANGUAGE_OPTIONS} current={progress.language} searchable
        onSave={(v) => save({ language: v })} onClose={() => setOpen(null)} />}
      {open === "level" && <Picker title="Change your target language level" options={LEVEL_OPTIONS} current={progress.level}
        onSave={(v) => save({ level: v })} onClose={() => setOpen(null)} />}
    </>
  );
}
