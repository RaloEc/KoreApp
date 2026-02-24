import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export interface SkinThematic {
  skin_id: number;
  name: string;
  theme_name: string;
  sub_theme: string;
  champion_id: number;
}

export function useSkinCoordination(teamSkins: (number | undefined)[], localPlayerPuuid: string | undefined) {
  const [suggestions, setSuggestions] = useState<SkinThematic[]>([]);
  const [availableSkins, setAvailableSkins] = useState<SkinThematic[]>([]);

  // 1. Cargar todas las skins del jugador local para tenerlas en caché
  useEffect(() => {
    if (!localPlayerPuuid) return;

    const fetchMySkins = async () => {
      const { data } = await supabase
        .from("player_skins")
        .select(`
          skin_id,
          skin_catalog (
            skin_id,
            name,
            theme_name,
            sub_theme,
            champion_id
          )
        `)
        .eq("puuid", localPlayerPuuid);

      if (data) {
        const skins = data.map((d: any) => d.skin_catalog).filter(Boolean);
        setAvailableSkins(skins);
      }
    };

    fetchMySkins();
  }, [localPlayerPuuid]);

  // 2. Detectar coordinaciones posibles
  useEffect(() => {
    const validTeamSkins = teamSkins.filter((id): id is number => !!id && id > 0);
    if (validTeamSkins.length === 0 || availableSkins.length === 0) {
      setSuggestions([]);
      return;
    }

    const checkCoordination = async () => {
      // Obtener temas de las skins del equipo
      const { data: teamThemes } = await supabase
        .from("skin_catalog")
        .select("theme_name, sub_theme")
        .in("skin_id", validTeamSkins);

      if (!teamThemes) return;

      const activeSubThemes = teamThemes
        .map(t => t.sub_theme)
        .filter((t): t is string => !!t);

      const activeMainThemes = teamThemes
        .map(t => t.theme_name)
        .filter((t): t is string => !!t && t !== 'Default' && t !== 'Classic');

      if (activeSubThemes.length === 0 && activeMainThemes.length === 0) {
        setSuggestions([]);
        return;
      }

      // Buscar si el jugador tiene skins de esos sub-temas O temas principales
      const matchingSkins = availableSkins.filter(skin => 
        (skin.sub_theme && activeSubThemes.includes(skin.sub_theme)) ||
        (skin.theme_name && activeMainThemes.includes(skin.theme_name))
      );

      setSuggestions(matchingSkins);
    };

    checkCoordination();
  }, [teamSkins, availableSkins]);

  return { suggestions, availableSkins };
}
