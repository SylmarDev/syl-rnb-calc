import {readFileSync, writeFileSync} from 'fs';
import path from 'path';
import {generateMoveDist} from '../ai';
import {buildDamageResults, CorpusCase} from './ai-reconstruct';

const corpusPath = path.join(__dirname, 'fixtures/ai/corpus.json');
const corpus = JSON.parse(readFileSync(corpusPath, 'utf8')) as {cases: CorpusCase[]};

const itRegenerates = process.env.UPDATE_AI_GOLDENS === '1' ? test : test.skip;

itRegenerates('regenerates ai goldens', () => {
  const regenerated = {
    cases: corpus.cases.map(caze => ({
      ...caze,
      expected: generateMoveDist(buildDamageResults(caze), caze.aiOptions),
    })),
  };
  writeFileSync(corpusPath, JSON.stringify(regenerated, null, 2) + '\n');
});
