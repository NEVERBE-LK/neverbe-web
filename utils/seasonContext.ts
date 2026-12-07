import { createContext, useContext } from "react";
import type { SeasonId } from "@/utils/getSeason";

export interface SeasonContextValue {
  season: SeasonId | null;
  fxEnabled: boolean;
  toggleFx: () => void;
}

export const SeasonContext = createContext<SeasonContextValue>({
  season: null,
  fxEnabled: true,
  toggleFx: () => {},
});

export function useSeason(): SeasonContextValue {
  return useContext(SeasonContext);
}
