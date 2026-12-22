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
      attacker: {species: 'Rhyperior', level: 50, nature: 'Adamant', evs: {}, ivs: {}, boosts: {}, moves: ['Earthquake']},
      defender: {species: 'Riolu', level: 50, nature: 'Adamant', evs: {}, ivs: {}, boosts: {}, moves: ['Rock Smash', 'Quick Attack', 'Feint', 'Screech']},
      field: {weather: '', terrain: ''},
      aiOptions: {...flagsOff},
      expected: [1],
    };
    expect(generateMoveDist(buildDamageResults(single), single.aiOptions)).toEqual([1]);
  });

  // Fails until PR #53 merges: for the setup/priority desperation check the decomp
  // AI sees Explosion / Self-Destruct / Misty Explosion damage without the defense
  // drop (half the raw roll), so a raw-roll KO must not fire the +11 priority
  // desperation bonus.
  describe('explosion moves see half', () => {
    test.each([
      ['Explosion', 'Electrode', [0.5000000000000001, 0.5000000000000001]],
      ['Self-Destruct', 'Electrode', [0.5000000000000001, 0.5000000000000001]],
      ['Misty Explosion', 'Weezing-Galar', [0.5, 0.5]],
    ])('%s: raw roll KOs the AI but the desperation check must not see a KO', (move, boomer, expected) => {
      const caze: CorpusCase = {
        name: `edge_${move.toLowerCase().replace(' ', '_')}_desperation_raw_ko`,
        label: `AI Snorlax at 51% HP vs ${boomer}'s ${move}: the raw roll KOs (>= 120) but the desperation check must see the halved roll (< 120), so Quick Attack must not take the +11 desperation bonus.`,
        attacker: {species: 'Snorlax', level: 50, nature: 'Adamant', evs: {}, ivs: {}, boosts: {}, moves: ['Quick Attack', 'Tackle'], curHP: 120},
        defender: {species: boomer, level: 50, nature: 'Hardy', evs: {}, ivs: {}, boosts: {}, moves: [move]},
        field: {weather: '', terrain: ''},
        aiOptions: {...flagsOff},
        expected: expected as number[],
      };
      expect(generateMoveDist(buildDamageResults(caze), caze.aiOptions)).toEqual(caze.expected);
    });
  });
});
