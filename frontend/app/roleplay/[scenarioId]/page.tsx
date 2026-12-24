"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Cover, ModeIntro, SavedNote } from "@/components/mode/ModeShell";
import { DARK_BTN } from "@/components/mode/parts";
import { useRoleplay } from "@/components/roleplay/RoleplayProvider";
import { useRoleplayId } from "@/lib/roleplay";

// Step 2: the picture of the chosen scenario, what happens in it, the three tasks and Start.
export default function RoleplayScenarioPage() {
  const scenarioId = useRoleplayId();
  const router = useRouter();
  const { scenarios, scenariosError, progress } = useRoleplay();
  const scenario = scenarios?.scenarios.find((s) => s.id === scenarioId);

  useEffect(() => {
    if (scenarios && !scenario) router.replace("/roleplay"); // unknown scenario id
  }, [scenarios, scenario, router]);

  // an unfinished chat is continued; "Start over" tells the chat to throw the saved one away
  const start = (restart = false) => router.push(`/roleplay/${scenarioId}/practice${restart ? "?restart=1" : ""}`);
  const saved = scenario?.saved ?? 0;

  return (
    <ModeIntro mode="roleplay" progress={progress} id={scenarioId} backLabel="All roleplays" title={scenario?.title} error={scenariosError}
      picture={scenario && <Cover src={scenario.cover} seed={scenario.id} title={scenario.title} mode="roleplay" eager size={72} />}
      actions={(
        <>
          <button onClick={() => start()} className={`${DARK_BTN} w-full sm:w-auto sm:px-12`}>{saved > 0 ? "Continue" : "Start"}</button>
          <SavedNote count={saved} onRestart={() => start(true)} />
        </>
      )}>
      <p>{scenario?.scenario}</p>
      <h2 className="mt-5 text-lg font-extrabold">Your tasks</h2>
      <ol className="mt-2 space-y-2">
        {scenario?.tasks.map((t, i) => (
          <li key={t} className="flex items-start gap-3">
            <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full rounded-bl-[0.2rem] bg-canvas text-sm font-bold text-ink">{i + 1}</span>
            <span className="pt-0.5">{t}</span>
          </li>
        ))}
      </ol>
    </ModeIntro>
  );
}
