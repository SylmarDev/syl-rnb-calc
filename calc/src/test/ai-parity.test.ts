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
