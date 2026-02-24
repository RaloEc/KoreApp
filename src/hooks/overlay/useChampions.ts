import { useState, useEffect } from "react";

export const useChampions = () => {
  const [championMap, setChampionMap] = useState<Record<number, string>>({});
  const [ddVersion, setDdVersion] = useState("15.2.1");

  useEffect(() => {
    const fetchChampions = async () => {
      try {
        const vRes = await fetch(
          "https://ddragon.leagueoflegends.com/api/versions.json",
        );
        const versions = await vRes.json();
        const latest = versions[0];
        setDdVersion(latest);
        const response = await fetch(
          `https://ddragon.leagueoflegends.com/cdn/${latest}/data/en_US/champion.json`,
        );
        const data = await response.json();
        const map: Record<number, string> = {};
        Object.values(data.data).forEach((champ: any) => {
          map[parseInt(champ.key)] = champ.id;
        });
        setChampionMap(map);
      } catch (error) {
        console.error("Failed to fetch champions:", error);
      }
    };
    fetchChampions();
  }, []);

  return { championMap, ddVersion };
};
