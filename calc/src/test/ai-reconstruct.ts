import {inGen} from './helper';

// shape matches solver test cases
interface CorpusPokemon {
  species: string;
  level: number;
  nature?: string;
  evs?: object;
  ivs?: object;
  item?: string;
  ability?: string;
  boosts?: object;
  status?: string;
  curHP?: number;
  moves: string[];
}

interface CorpusField {
  weather?: string;
  terrain?: string;
  attackerSide?: object;
  defenderSide?: object;
}

export interface CorpusCase {
  name: string;
  label: string;
  attacker: CorpusPokemon;
  defender: CorpusPokemon;
  field: CorpusField;
  aiOptions: {[key: string]: boolean};
  expected: number[];
}

function buildPokemon(g: any, data: CorpusPokemon) {
  const options: any = {
    level: data.level,
    nature: data.nature,
    evs: data.evs || {},
    ivs: data.ivs || {},
    boosts: data.boosts || {},
    status: data.status || '',
    moves: data.moves,
  };
  if (data.curHP !== undefined) options.curHP = data.curHP;
  if (data.item) options.item = data.item;
  if (data.ability) options.ability = data.ability;
  return g.Pokemon(data.species, options);
}

// damageResults[0] = results where the player attacks, damageResults[1] = AI.
// attacker is AI "defender" is player
export function buildDamageResults(caze: CorpusCase): [any[], any[]] {
  const playerResults: any[] = [];
  const aiResults: any[] = [];
  inGen(8, g => {
    const ai = buildPokemon(g, caze.attacker);
    const player = buildPokemon(g, caze.defender);
    const options: any = {};
    if (caze.field.weather) options.weather = caze.field.weather;
    if (caze.field.terrain) options.terrain = caze.field.terrain;
    if (caze.field.attackerSide) options.attackerSide = caze.field.attackerSide;
    if (caze.field.defenderSide) options.defenderSide = caze.field.defenderSide;
    const field = g.Field(options);

    for (const moveName of caze.defender.moves) {
      playerResults.push(
        g.calculate(player.clone(), ai.clone(), g.Move(moveName), field.clone().swap())
      );
    }
    for (const moveName of caze.attacker.moves) {
      aiResults.push(
        g.calculate(ai.clone(), player.clone(), g.Move(moveName), field)
      );
    }
  });
  return [playerResults, aiResults];
}
