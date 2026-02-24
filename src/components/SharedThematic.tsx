import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

interface SharedTheme {
  theme_name: string;
  sub_theme: string;
  member_count: number;
  total_skins_available: number;
}

export function SharedThematic({
  puuids,
  compact = false,
  socialOnly = false,
}: {
  puuids: string[];
  compact?: boolean;
  socialOnly?: boolean;
}) {
  const [sharedThemes, setSharedThemes] = useState<SharedTheme[]>([]);
  const [loading, setLoading] = useState(false);

  const isAlone = puuids.length === 1;
  const puuidsKey = JSON.stringify(puuids);

  // Si socialOnly está activo, no mostramos nada si estamos solos
  if (socialOnly && isAlone) return null;

  useEffect(() => {
    if (!puuids || puuids.length === 0) {
      setSharedThemes([]);
      return;
    }

    const fetchSharedThemes = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.rpc("get_shared_lobby_themes", {
          member_puuids: puuids,
        });

        if (error) throw error;

        let visibleThemes = data || [];

        if (socialOnly) {
          // Si es socialOnly, solo queremos temas que REALMENTE se compartan
          visibleThemes = visibleThemes.filter(
            (t: SharedTheme) => t.member_count > 1,
          );
        } else if (isAlone) {
          // Si estamos solos en vista normal, mostramos el top 5
          visibleThemes = visibleThemes.slice(0, 5);
        }

        setSharedThemes(visibleThemes);
      } catch (err) {
        console.error("Error fetching shared themes:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSharedThemes();
  }, [puuidsKey, isAlone]);

  if (loading) return null;

  // Si no hay temas y estamos en modo social (o no estamos solos), ocultamos
  if (sharedThemes.length === 0 && (socialOnly || !isAlone)) return null;

  return (
    <div
      className={`rounded-lg ${compact ? "p-1.5 gap-1.5" : "p-3 space-y-2"} border transition-all duration-500 ${
        isAlone
          ? "bg-white/2 border-white/5"
          : "bg-blue-500/5 border-blue-500/20 shadow-[0_0_15px_-5px_rgba(59,130,246,0.2)]"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`${compact ? "text-[8px]" : "text-[10px]"} font-black uppercase tracking-widest ${
            isAlone ? "text-gray-400" : "text-blue-400"
          }`}
        >
          {isAlone ? "Tu Colección Principal" : "Sets Compartidos"}
        </span>
        <div
          className={`h-px flex-1 ${isAlone ? "bg-white/5" : "bg-blue-500/10"}`}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {sharedThemes.map((theme, i) => (
          <div
            key={i}
            className={`flex items-center gap-2 border ${compact ? "px-1.5 py-1" : "px-2.5 py-1.5"} rounded-md transition-all group ${
              isAlone
                ? "bg-white/5 border-white/5 hover:border-white/20"
                : "bg-black/40 border-white/5 hover:border-blue-500/30"
            }`}
          >
            <div className="flex flex-col">
              <span
                className={`text-[10px] font-bold transition-colors ${
                  isAlone
                    ? "text-gray-300"
                    : "text-white group-hover:text-blue-300"
                }`}
              >
                {theme.sub_theme || theme.theme_name}
              </span>
              <span className="text-[8px] text-gray-500 uppercase tracking-tighter">
                {isAlone
                  ? `${theme.total_skins_available} Skins ${theme.sub_theme ? "del equipo" : "del tema"}`
                  : `${theme.member_count} Jugadores con este tema`}
              </span>
            </div>
            {!isAlone && (
              <div
                className={`flex items-center justify-center ${compact ? "w-4 h-4 text-[8px]" : "w-6 h-6 text-[10px]"} rounded bg-blue-500/10 text-blue-400 font-black`}
              >
                {theme.member_count}
              </div>
            )}
          </div>
        ))}

        {isAlone && sharedThemes.length === 0 && (
          <span className="text-[10px] text-gray-600 italic">
            No se han detectado skins de colecciones de Esports aún.
          </span>
        )}
      </div>
    </div>
  );
}
