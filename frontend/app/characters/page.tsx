"use client";
import { useEffect } from "react";
import { CharacterPortrait } from "@/components/characters/CharacterPortrait";
import { useCharacters } from "@/components/characters/CharactersProvider";
import { ModeHome, PictureTile, TileGrid } from "@/components/mode/ModeShell";
import { CHARACTERS_INTRO } from "@/lib/characters";

const KIND = { history: "History", myth: "Myth", fiction: "Fiction" };

// Step 1: a grid of characters, each a portrait with their name. Picking one opens its intro page.
export default function CharactersPage() {
  const { list, listError, reloadList, progress } = useCharacters();

  useEffect(() => { reloadList(); }, [reloadList]); // fresh "talked to" checks every time the grid opens

  return (
    <ModeHome mode="characters" progress={progress} lead={CHARACTERS_INTRO} done={list?.talked ?? 0} total={list?.total ?? 0} unit="characters"
      error={listError} onRetry={reloadList} loading={!list} credit="wikipedia">
      <TileGrid>
        {list?.characters.map((c, i) => (
          <PictureTile key={c.id} mode="characters" id={c.id} i={i} title={c.name} tag={KIND[c.kind]} done={c.saved > 0} label={c.saved > 0 ? `${c.name}, conversation started` : c.name}>
            <CharacterPortrait id={c.id} emoji={c.emoji} hue={c.hue} cover={c.cover} />
          </PictureTile>
        ))}
      </TileGrid>
    </ModeHome>
  );
}
