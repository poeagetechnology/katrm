import fs from 'node:fs';
import { facts, pageMeta } from './siteConfig';

// The owner has not confirmed these yet, so no page may state them.
const unconfirmed = /\b2018\b|16,000|16000|140\+|more than 140/;

test('unconfirmed figures are left empty in the configuration', () => {
  expect(facts.foundedYear).toBeNull();
  expect(facts.projectsCompleted).toBeNull();
  expect(facts.distanceCycledKm).toBeNull();
  expect(JSON.stringify(pageMeta)).not.toMatch(unconfirmed);
});

test('no page, component or head tag states an unconfirmed figure', () => {
  const root = `${__dirname}/..`;
  const files = ['index.html', ...['src/Pages', 'src/Commponent'].flatMap((dir) => fs.readdirSync(`${root}/${dir}`)
    .filter((name) => /\.jsx$/.test(name) && !name.includes('.test.'))
    .map((name) => `${dir}/${name}`))];
  files.forEach((file) => {
    expect([file, fs.readFileSync(`${root}/${file}`, 'utf8').match(unconfirmed)?.[0]]).toEqual([file, undefined]);
  });
});
