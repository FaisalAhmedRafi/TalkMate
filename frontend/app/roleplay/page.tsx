"use client";
import { useEffect } from "react";
import { Cover, ModeHome, PictureTile, TileGrid } from "@/components/mode/ModeShell";
import { useRoleplay } from "@/components/roleplay/RoleplayProvider";
import { ROLEPLAY_INTRO } from "@/lib/roleplay";

// Step 1: a grid of scenarios, each a picture with its title and category. Picking one opens its intro page.
export default function RoleplayScenariosPage() {
  const { scenarios, scenariosError, reloadScenarios, progress } = useRoleplay();

  useEffect(() => { reloadScenarios(); }, [reloadScenarios]); // fresh check marks after a chat

  return (
    <ModeHome mode="roleplay" progress={progress} lead={ROLEPLAY_INTRO} done={scenarios?.practiced ?? 0} total={scenarios?.total ?? 0} unit="roleplays"
      error={scenariosError} onRetry={reloadScenarios} loading={!scenarios} credit="photos">
      <TileGrid>
        {scenarios?.scenarios.map((s, i) => (
          <PictureTile key={s.id} mode="roleplay" id={s.id} i={i} title={s.title} tag={s.category} done={s.practiced} label={`${s.title}, ${s.category}${s.practiced ? ", practised" : ""}`}>
            <Cover src={s.cover} seed={s.id} title={s.title} mode="roleplay" />
          </PictureTile>
        ))}
      </TileGrid>
    </ModeHome>
  );
}
