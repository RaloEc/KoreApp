import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export interface PlayerNote {
  target_puuid: string;
  note: string | null;
  tags: string[] | null;
}

export function usePlayerNotes(puuids: (string | undefined)[]) {
  const [notes, setNotes] = useState<Record<string, PlayerNote>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchNotes() {
      // Filter out undefined puuids
      const validPuuids = puuids.filter((p): p is string => !!p);
      
      if (validPuuids.length === 0) return;
      
      setLoading(true);

      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
         setLoading(false);
         return;
      }

      const { data, error } = await supabase
        .from("player_notes")
        .select("target_puuid, note, tags")
        .eq("user_id", user.id)
        .in("target_puuid", validPuuids);

      if (error) {
        console.error("Error fetching player notes:", error);
      } else if (data) {
        const notesMap: Record<string, PlayerNote> = {};
        data.forEach((note) => {
          notesMap[note.target_puuid] = note;
        });
        setNotes(notesMap);
      }
      setLoading(false);
    }

    fetchNotes();
  }, [JSON.stringify(puuids)]); 

  return { notes, loading };
}
