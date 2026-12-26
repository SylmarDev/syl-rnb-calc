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
  toxicCounter?: number;
  curHP?: number;
  moves: string[];
}

interface CorpusField {
  weather?: string;
  terrain?: string;
  isTrickRoom?: boolean;
  isGravity?: boolean;
  isCrit?: boolean;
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

function buildPokemon(g: any, data: CorpusPokemon, moves: any[]) {
  const options: any = {
    level: data.level,
    nature: data.nature,
    evs: data.evs || {},
    ivs: data.ivs || {},
    boosts: data.boosts || {},
    status: data.status || '',
    moves,
  };
  if (data.curHP !== undefined) options.curHP = data.curHP;
  if (data.item) options.item = data.item;
  if (data.ability) options.ability = data.ability;
  if (data.toxicCounter) options.toxicCounter = data.toxicCounter;
  return g.Pokemon(data.species, options);
}

// damageResults[0] = results where the player attacks, damageResults[1] = AI.
// attacker is AI "defender" is player
export function buildDamageResults(caze: CorpusCase): [any[], any[]] {
  let playerResults: any[] = [];
  let aiResults: any[] = [];
  inGen(8, g => {
    const aiMoves = caze.attacker.moves.map(
      name => g.Move(name, {
        ability: caze.attacker.ability || undefined,
        item: caze.attacker.item || undefined,
      })
    );
    const playerMoves = caze.defender.moves.map(
      name => g.Move(
        name,
        {
          ability: caze.defender.ability || undefined,
          item: caze.defender.item || undefined,
          ...(caze.field.isCrit ? {isCrit: true} : {}),
        }
      )
    );
    const ai = buildPokemon(g, caze.attacker, aiMoves);
    const player = buildPokemon(g, caze.defender, playerMoves);
    const options: any = {};
    if (caze.field.weather) options.weather = caze.field.weather;
    if (caze.field.terrain) options.terrain = caze.field.terrain;
    if (caze.field.isTrickRoom) options.isTrickRoom = true;
    if (caze.field.isGravity) options.isGravity = true;
    if (caze.field.attackerSide) options.attackerSide = caze.field.attackerSide;
    if (caze.field.defenderSide) options.defenderSide = caze.field.defenderSide;
    const field = g.Field(options);

    for (const move of playerMoves) {
      playerResults.push(
        g.calculate(player.clone(), ai.clone(), move, field.clone().swap())
      );
    }
    for (const move of aiMoves) {
      aiResults.push(
        g.calculate(ai.clone(), player.clone(), move, field)
      );
    }
  });
  return [playerResults, aiResults];
}
