import {readFileSync} from 'fs';
import path from 'path';
import {generateMoveDist} from '../ai';
import {buildDamageResults, CorpusCase} from './ai-reconstruct';

const corpus = JSON.parse(
  readFileSync(path.join(__dirname, 'fixtures/ai/corpus.json'), 'utf8')
) as {cases: CorpusCase[]};

test.each(corpus.cases)('$name', caze => {
  expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
});

// slop edge-case tests from simulator
describe('invariants', () => {
  test.each(corpus.cases)('$name: NaN-free, finite, length === named moves, sums to 1', caze => {
    const dist = generateMoveDist(buildDamageResults(caze), caze.aiOptions);
    expect(dist).toHaveLength(caze.attacker.moves.length);
    for (const value of dist) {
      expect(Number.isNaN(value)).toBe(false);
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
    }
    expect(dist.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
  });
});

describe('edge cases', () => {
  const flagsOff = {
    firstTurnOutAiOpt: false,
    suckerPunchAiOpt: false,
    lastMonAiOpt: false,
    playerLastMonAiOpt: false,
    playerCharmedOrConfusedAiOpt: false,
    tauntAiOpt: false,
    imprisonAiOpt: false,
    encoreAiOpt: false,
    playerFirstTurnOutAiOpt: false,
    magnetRiseAiOpt: false,
    playerMagnetRisenAiOpt: false,
    playerGroundedAiOpt: false,
    protectIncentiveAiOpt: false,
    protectDisincentiveAiOpt: false,
    protectLastAiOpt: false,
    protectLastTwoAiOpt: false,
    enableDebugLogging: false,
  };

  test('single-move moveset flushes the whole distribution onto that move', () => {
    const single: CorpusCase = {
      name: 'edge_single_move_flush',
      label: 'Rhyperior-style single attacking move: the one named move must take 100%.',
      attacker: {
        species: 'Rhyperior', level: 50, nature: 'Adamant', evs: {}, ivs: {}, boosts: {},
        moves: ['Earthquake'],
      },
      defender: {
        species: 'Riolu', level: 50, nature: 'Adamant', evs: {}, ivs: {}, boosts: {},
        moves: ['Rock Smash', 'Quick Attack', 'Feint', 'Screech'],
      },
      field: {weather: '', terrain: ''},
      aiOptions: {...flagsOff},
      expected: [1],
    };
    expect(generateMoveDist(buildDamageResults(single), single.aiOptions)).toEqual([1]);
  });

  describe('explosion moves see half damage', () => {
    test.each([
      ['Explosion', 'Electrode', [0.5000000000000001, 0.5000000000000001]],
      ['Self-Destruct', 'Electrode', [0.5000000000000001, 0.5000000000000001]],
      ['Misty Explosion', 'Weezing-Galar', [0.5, 0.5]],
    ])(
      '%s: raw roll KOs the AI but the desperation check must not see a KO',
      (move, boomer, expected) => {
      const caze: CorpusCase = {
        name: `edge_${move.toLowerCase().replace(' ', '_')}_desperation_raw_ko`,
        label: `AI Snorlax at 51% HP vs ${boomer}'s ${move}: the raw roll KOs (>= 120) ` +
          'but the desperation check must see the halved roll (< 120), so Quick Attack ' +
          'must not take the +11 desperation bonus.',
        attacker: {
          species: 'Snorlax', level: 50, nature: 'Adamant', evs: {}, ivs: {}, boosts: {},
          moves: ['Quick Attack', 'Tackle'], curHP: 120,
        },
        defender: {
          species: boomer, level: 50, nature: 'Hardy', evs: {}, ivs: {}, boosts: {},
          moves: [move],
        },
        field: {weather: '', terrain: ''},
        aiOptions: {...flagsOff},
        expected: expected as number[],
      };
      expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
    });
  });

  describe('Grassy Glide is priority in Grassy terrain', () => {
    // both moves always KO, AI is slower: the terrain kill bonus (priority) is the only difference
    test.each([
      ['Grassy', [1.0000000000000002, 0]],
      ['', [0.5000000000000001, 0.5000000000000001]],
    ])('terrain %s: boosted Rillaboom kills with Grassy Glide and Close Combat',
      (terrain, expected) => {
      const caze: CorpusCase = {
        name: `edge_grassy_glide_kill_bonus_${terrain || 'no_terrain'}`,
        label: 'AI Rillaboom (Choice Band, +2 atk) vs faster Weavile: both Grassy Glide and ' +
          'Close Combat always KO. In Grassy terrain Grassy Glide must be treated as priority ' +
          '(+6 kill bonus vs Close Combat\'s +3) and take the whole distribution.',
        attacker: {
          species: 'Rillaboom', level: 50, nature: 'Adamant', evs: {atk: 252}, ivs: {},
          boosts: {atk: 2}, item: 'Choice Band', moves: ['Grassy Glide', 'Close Combat'],
        },
        defender: {
          species: 'Weavile', level: 50, nature: 'Jolly', evs: {spe: 252}, ivs: {}, boosts: {},
          moves: ['Bite', 'Feint'],
        },
        field: {weather: '', terrain},
        aiOptions: {...flagsOff},
        expected: expected as number[],
      };
      expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
    });

    test.each([
      ['Grassy', [1.0000000000000002, 0]],
      ['', [0.31250000000000006, 0.6875]],
    ])('terrain %s: dead-to-player Rillaboom at 40 HP gets the priority desperation bonus ' +
      'on Grassy Glide', (terrain, expected) => {
      const caze: CorpusCase = {
        name: `edge_grassy_glide_desperation_${terrain || 'no_terrain'}`,
        label: 'AI Rillaboom at 40 HP is dead to the player Weavile and slower. Grassy Glide ' +
          'is priority in Grassy terrain, so it takes the +11 priority desperation bonus and ' +
          'dominates; without terrain Close Combat (4x) keeps the distribution.',
        attacker: {
          species: 'Rillaboom', level: 50, nature: 'Adamant', evs: {atk: 252}, ivs: {},
          boosts: {}, curHP: 40, moves: ['Grassy Glide', 'Close Combat'],
        },
        defender: {
          species: 'Weavile', level: 50, nature: 'Jolly', evs: {spe: 252, atk: 252}, ivs: {},
          boosts: {}, moves: ['Icicle Crash', 'Night Slash'],
        },
        field: {weather: '', terrain},
        aiOptions: {...flagsOff},
        expected: expected as number[],
      };
      expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
    });
  });

  describe('Counter / Mirror Coat Sturdy full-HP bonus', () => {
    test.each([
      ['Mirror Coat', ['Focus Blast', 'Psychic'], 'Gardevoir'],
      ['Counter', ['Brick Break', 'Rock Slide'], 'Machamp'],
    ])('%s gets +2 when player can KO but AI has Sturdy at 100% HP and only %s-split moves',
      (counterMove, playerMoves, playerSpecies) => {
      const caze: CorpusCase = {
        name: `edge_${counterMove.toLowerCase().replace(' ', '_')}_sturdy_full_hp_only_split`,
        label: `AI Avalugg with Sturdy at 100% HP vs a player that can KO it and has only ` +
          `${counterMove == 'Mirror Coat' ? 'special' : 'physical'} moves: per the docs ` +
          'Counter/Mirror Coat must score 6+2 = 8 and stay a live option; the 3.3.4 ' +
          'status-move scoring rules must not flush it to 0% (issue #48).',
        attacker: {
          species: 'Avalugg', level: 50, nature: 'Hardy', evs: {}, ivs: {}, ability: 'Sturdy',
          boosts: {}, moves: [counterMove, 'Body Slam'],
        },
        defender: {
          species: playerSpecies, level: 100, nature: 'Modest', evs: {spa: 252, atk: 252},
          ivs: {}, boosts: {}, moves: playerMoves,
        },
        field: {weather: '', terrain: ''},
        aiOptions: {...flagsOff},
        expected: [0.9800000000000001, 0.019999999999999997] as number[],
      };
      expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
    });
  });

  test('Burn Up on a non-Fire attacker is scored -20', () => {
    const caze: CorpusCase = {
      name: 'edge_burn_up_not_fire',
      label: 'AI Garchomp with Burn Up vs Machamp: Burn Up outdamages the non-STAB Flash ' +
        'Cannon, but a non-Fire Burn Up user must take the -20 so Flash Cannon takes the ' +
        'distribution.',
      attacker: {
        species: 'Garchomp', level: 50, nature: 'Modest', evs: {}, ivs: {}, boosts: {},
        moves: ['Burn Up', 'Flash Cannon'],
      },
      defender: {
        species: 'Machamp', level: 50, nature: 'Hardy', evs: {}, ivs: {}, boosts: {},
        moves: ['Tackle'],
      },
      field: {weather: '', terrain: ''},
      aiOptions: {...flagsOff},
      expected: [0, 1],
    };
    expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
  });

  describe('Zap Cannon counts as a paralyzing move', () => {
    test.each([
      ['Nidoking', [0, 1]],
      ['Goodra', [0.8500000000000001, 0.15000000000000002]],
    ])('vs %s: para-move scoring applies (immune mons get the -20 block)',
      (defender, expected) => {
      const caze: CorpusCase = {
        name: `edge_zap_cannon_${defender.toLowerCase()}`,
        label: `AI Magnezone with Zap Cannon + Flash Cannon vs ${defender}: Zap Cannon must go ` +
          'through the paralyzingMoves scoring (+7 incentive), and vs a Ground type it must ' +
          'take the -20 immunity block instead.',
        attacker: {
          species: 'Magnezone', level: 50, nature: 'Modest', evs: {}, ivs: {}, boosts: {},
          moves: ['Zap Cannon', 'Flash Cannon'],
        },
        defender: {
          species: defender, level: 50, nature: 'Hardy', evs: {}, ivs: {}, boosts: {},
          moves: ['Tackle'],
        },
        field: {weather: '', terrain: ''},
        aiOptions: {...flagsOff},
        expected: expected as number[],
      };
      expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
    });
  });

  describe('First Impression lead vs later turn', () => {
    test.each([
      [true, [1, 0]],
      [false, [0, 1]],
    ])('firstTurnOut %s: lead First Impression vs Liquidation', (firstTurnOut, expected) => {
      const caze: CorpusCase = {
        name: `edge_first_impression_${firstTurnOut ? 'first_turn' : 'later_turn'}`,
        label: `AI Golisopod with First Impression + Liquidation. ${firstTurnOut ?
          'On its first turn out First Impression is a lead move and takes the whole ' +
          'distribution even though Liquidation outdamages it.' :
          'On later turns First Impression loses the lead bonus and Liquidation (the higher ' +
          'damage move) takes over.'}`,
        attacker: {
          species: 'Golisopod', level: 50, nature: 'Adamant', evs: {atk: 252}, ivs: {},
          boosts: {}, moves: ['First Impression', 'Liquidation'],
        },
        defender: {
          species: 'Goodra', level: 50, nature: 'Hardy', evs: {}, ivs: {}, boosts: {},
          moves: ['Tackle'],
        },
        field: {weather: '', terrain: ''},
        aiOptions: {...flagsOff, firstTurnOutAiOpt: firstTurnOut},
        expected: expected as number[],
      };
      expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
    });
  });
});
