"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CharacterPortrait } from "@/components/characters/CharacterPortrait";
import { useCharacters } from "@/components/characters/CharactersProvider";
import { ModeIntro, SavedNote } from "@/components/mode/ModeShell";
import { DARK_BTN } from "@/components/mode/parts";
import { useCharacterId } from "@/lib/characters";

// Step 2: the chosen character's picture, who they are, and Start.
export default function CharacterIntroPage() {
  const characterId = useCharacterId();
  const router = useRouter();
  const { list, listError, progress } = useCharacters();
  const c = list?.characters.find((x) => x.id === characterId);

  useEffect(() => {
    if (list && !c) router.replace("/characters"); // unknown character id
  }, [list, c, router]);

  // a saved conversation is continued; "Start over" tells the chat to throw it away
  const start = (restart = false) => router.push(`/characters/${characterId}/practice${restart ? "?restart=1" : ""}`);

  return (
    <ModeIntro mode="characters" progress={progress} id={characterId} backLabel="All characters" title={c?.name} error={listError}
      picture={c && <div className="absolute inset-0"><CharacterPortrait id={c.id} emoji={c.emoji} hue={c.hue} cover={c.cover} emojiClass="text-7xl" /></div>}
      facts={[progress.language, progress.level, `Feedback in ${progress.nativeLanguage}`]}
      actions={(
        <>
          <button onClick={() => start()} className={`${DARK_BTN} w-full sm:w-auto sm:px-12`}>{c && c.saved > 0 ? "Continue" : "Start talking"}</button>
          <SavedNote count={c?.saved ?? 0} onRestart={() => start(true)} />
        </>
      )}>
      <p>{c?.about}</p>
    </ModeIntro>
  );
}
