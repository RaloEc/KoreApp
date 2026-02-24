const SUPABASE_URL = 'https://qeeaptyhcqfaqdecsuqc.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFlZWFwdHloY3FmYXFkZWNzdXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxMTQxNzgsImV4cCI6MjA3MDY5MDE3OH0.j4SBjerO0y0RHVj2iR5LXS1r7MCqfc-jnvRmKzMtDPU';

async function updateCatalog() {
    try {
        console.log('📥 Descargando universos para mapeo de temáticas (es_mx)...');
        const univRes = await fetch('https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/es_mx/v1/universes.json');
        const universes = await univRes.json();
        
        // Creamos un mapa de SkinSetID -> Nombre del Universo
        const setIdToTheme = {};
        universes.forEach(u => {
            if (u.skinSets) {
                u.skinSets.forEach(setId => {
                    setIdToTheme[setId] = u.name;
                });
            }
        });

        console.log('📥 Descargando resumen de campeones para mapeo de nombres (es_mx)...');
        const champRes = await fetch('https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/es_mx/v1/champion-summary.json');
        const champSummary = await champRes.json();
        
        const idToAlias = {};
        champSummary.forEach(c => {
            idToAlias[c.id] = c.alias;
        });

        console.log('📥 Descargando datos de skins desde Community Dragon (es_mx)...');
        const response = await fetch('https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/es_mx/v1/skins.json');
        if (!response.ok) throw new Error('No se pudo descargar el JSON de skins');
        const skinsRaw = await response.json();

        const skins = Object.values(skinsRaw).map(skin => {
            // Buscamos el tema usando skinLines
            let theme = null;
            if (skin.skinLines && skin.skinLines.length > 0) {
                for (const line of skin.skinLines) {
                    if (setIdToTheme[line.id]) {
                        theme = setIdToTheme[line.id];
                        break;
                    }
                }
            }

            // --- LÓGICA DE CLASIFICACIÓN (SUB-THEMES) ---
            let subTheme = null;

            // Equipos de Esports (Nombres suelen ser globales)
            const teams = [
                { id: 'Fnatic', patterns: ['Fnatic', 'FNC'] },
                { id: 'T1', patterns: ['SKT T1', 'T1'] },
                { id: 'TPA', patterns: ['TPA', 'Taipei Assassins'] },
                { id: 'Samsung White', patterns: ['Samsung White', 'SSW'] },
                { id: 'Samsung Galaxy', patterns: ['Samsung Galaxy', 'SSG'] },
                { id: 'Invictus Gaming', patterns: ['Invictus Gaming', 'iG'] },
                { id: 'FunPlus Phoenix', patterns: ['FunPlus Phoenix', 'FPX'] },
                { id: 'DWG KIA', patterns: ['DWG KIA', 'DAMWON Gaming', 'DWG'] },
                { id: 'Edward Gaming', patterns: ['Edward Gaming', 'EDG'] },
                { id: 'DRX', patterns: ['DRX'] }
            ];

            const nameUpper = skin.name.toUpperCase();
            
            // Si el tema es Esports (o nulo pero parece de esports), buscamos el equipo
            if (theme === 'Esports' || theme === 'E-sports' || !theme) {
                for (const team of teams) {
                    if (team.patterns.some(p => {
                        const pUpper = p.toUpperCase();
                        if (pUpper.length <= 3) {
                            return nameUpper.includes(` ${pUpper} `) || 
                                   nameUpper.startsWith(`${pUpper} `) || 
                                   nameUpper.endsWith(` ${pUpper}`);
                        }
                        return nameUpper.includes(pUpper);
                    })) {
                        subTheme = team.id;
                        theme = 'E-sports';
                        break;
                    }
                }

                // Si no es un equipo, ver si es una skin genérica de Worlds / MSI (Patrones en ES)
                if (!subTheme) {
                    if (nameUpper.includes('WORLDS') || nameUpper.includes('MUNDIAL') || nameUpper.includes('CAMPEONATO')) {
                        subTheme = 'Worlds';
                        theme = 'E-sports';
                    } else if (nameUpper.includes('CONQUEROR') || nameUpper.includes('CONQUISTADOR') || nameUpper.includes('CHALLENGER') || nameUpper.includes('RETADOR')) {
                        subTheme = 'MSI/Seasonal';
                        theme = 'E-sports';
                    }
                }
            }

            // Fallback: si el nombre tiene ":", el prefijo suele ser el tema (ej: PROYECTO: Yi)
            if (!theme && skin.name.includes(':')) {
                theme = skin.name.split(':')[0].trim();
            }
            
            const championId = Math.floor(skin.id / 1000);
            const skinIndex = skin.id % 1000;
            const alias = idToAlias[championId] || 'Unknown';

            return {
                skin_id: skin.id,
                name: skin.name,
                champion_id: championId,
                theme_name: theme,
                sub_theme: subTheme,
                is_base: skin.isBase,
                rarity: skin.rarity,
                splash_url: `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${alias}_${skinIndex}.jpg`
            };
        });

        console.log(`✅ Procesadas ${skins.length} skins. Subiendo a Supabase...`);

        const chunkSize = 100;
        for (let i = 0; i < skins.length; i += chunkSize) {
            const chunk = skins.slice(i, i + chunkSize);
            const res = await fetch(`${SUPABASE_URL}/rest/v1/skin_catalog`, {
                method: 'POST',
                headers: {
                    'apikey': SUPABASE_KEY,
                    'Authorization': `Bearer ${SUPABASE_KEY}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify(chunk)
            });
            if (!res.ok) {
                const text = await res.text();
                throw new Error(`Error en Supabase: ${text}`);
            }
            console.log(`🚀 Progreso: ${Math.min(i + chunkSize, skins.length)}/${skins.length}`);
        }

        console.log('🎉 ¡Catálogo actualizado correctamente con Data Dragon!');

    } catch (err) {
        console.error('❌ Error actualizando catálogo:', err);
    }
}

updateCatalog();
