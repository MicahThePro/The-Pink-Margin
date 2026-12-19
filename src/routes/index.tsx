import { createFileRoute } from "@tanstack/react-router";
import { CharacterChoice } from "@/components/character-choice";

export const Route = createFileRoute("/")({
  component: CharacterChoice,
});
