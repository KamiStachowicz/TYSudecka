/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

import { fetchArticles, fetchArticlesFrom, type Article } from '@/lib/feeds';
import { checkForNewArticles, markArticlesSeen } from '@/lib/notifications';
import type { Settings } from '@/lib/settings';
import { KEYS } from '@/lib/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
}));
jest.mock('expo-background-task', () => ({ BackgroundTaskResult: {} }));
jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/lib/widget', () => ({ updateNewsWidget: jest.fn() }));
jest.mock('@/lib/feeds', () => ({ fetchArticles: jest.fn(), fetchArticlesFrom: jest.fn() }));

const HOUR = 3600_000;
const art = (id: string, hoursAgo = 1): Article => ({
  id,
  title: `Artykuł ${id}`,
  link: '',
  date: new Date(Date.now() - hoursAgo * HOUR),
  image: null,
  summary: 'x'.repeat(300),
  html: '',
});
const setup = (latest: Article[], towns: Article[] = []) => {
  jest.mocked(fetchArticles).mockResolvedValue(latest);
  jest.mocked(fetchArticlesFrom).mockResolvedValue(towns);
};
const settings = (s: Partial<Settings>) => AsyncStorage.setItem(KEYS.settings, JSON.stringify(s));
const sent = () =>
  jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map((c) => c[0].content.data!.articleId);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

test('pierwsze sprawdzenie nie zasypuje starymi wiadomościami', async () => {
  await settings({ notify: 'all' });
  setup([art('1'), art('2')]);
  await checkForNewArticles({ notify: true });
  expect(sent()).toEqual([]);
});

test('nowy artykuł daje jedno powiadomienie i nie powtarza się', async () => {
  await settings({ notify: 'all' });
  setup([art('1')]);
  await checkForNewArticles({ notify: true });
  setup([art('2'), art('1')]);
  await checkForNewArticles({ notify: true });
  await checkForNewArticles({ notify: true });
  expect(sent()).toEqual(['2']);
  const { content } = jest.mocked(Notifications.scheduleNotificationAsync).mock.calls[0][0];
  expect(content.body!.length).toBeLessThanOrEqual(160);
});

test('najwyżej 3 naraz, najnowszy na wierzchu', async () => {
  await settings({ notify: 'all' });
  setup([art('0')]);
  await checkForNewArticles({ notify: true });
  setup([art('5'), art('4'), art('3'), art('2'), art('1')]);
  await checkForNewArticles({ notify: true });
  expect(sent()).toEqual(['3', '4', '5']);
});

test('artykuły starsze niż doba są pomijane', async () => {
  await settings({ notify: 'all' });
  setup([art('1')]);
  await checkForNewArticles({ notify: true });
  setup([art('9', 30)]);
  await checkForNewArticles({ notify: true });
  expect(sent()).toEqual([]);
});

test('włączenie trybu „Z moich miejscowości” nie wysyła starych artykułów z tych miejscowości', async () => {
  await settings({ notify: 'off', favouriteTowns: [134] });
  setup([art('1')], [art('50'), art('51')]);
  await checkForNewArticles({ notify: false });
  await settings({ notify: 'mine', favouriteTowns: [134] });
  await checkForNewArticles({ notify: true });
  expect(sent()).toEqual([]);
  setup([art('1'), art('60')], [art('52'), art('50'), art('51')]);
  await checkForNewArticles({ notify: true });
  expect(sent()).toEqual(['52']);
});

test('wyłączone powiadomienia milczą, a artykuł przeczytany w aplikacji nie wraca jako powiadomienie', async () => {
  await settings({ notify: 'off' });
  setup([art('1')]);
  await checkForNewArticles({ notify: true });
  setup([art('2')]);
  await checkForNewArticles({ notify: true });
  await settings({ notify: 'all' });
  await markArticlesSeen(['3']);
  setup([art('3'), art('2')]);
  await checkForNewArticles({ notify: true });
  expect(sent()).toEqual([]);
});
