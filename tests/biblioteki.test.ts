/// <reference types="jest" />
// Wersje bibliotek natywnych muszą być takie, jakie zaleca Expo, także tych, których nie ma w package.json.
// Bez tego testy i eksport przechodzą, a budowanie aplikacji na telefon się wywala (tak było z react-native-worklets).
const semver = require('semver');

const recommended: Record<string, string> = require('expo/bundledNativeModules.json');
const packages: Record<string, { version?: string }> = require('../package-lock.json').packages;

test('biblioteki natywne są w wersjach zalecanych przez Expo', () => {
  const wrong = Object.entries(packages)
    .map(([path, { version }]) => ({ name: path.split('node_modules/').pop()!, version }))
    .filter(({ name, version }) => recommended[name] && version && !semver.satisfies(version, recommended[name]))
    .map(({ name, version }) => `${name} ${version}, zalecana ${recommended[name]}`);
  expect(wrong).toEqual([]);
});
