import { expect, test, describe } from 'vitest';

import { parseLyrics, formatLRCTime, Lyric, matchingLyrics, Song } from './lyrics';

describe('parse lyrics', () => {
  test('edge case', () => {
    expect(parseLyrics('')).toEqual<Lyric>(null);
    expect(parseLyrics(' ')).toEqual<Lyric>(null);
    expect(parseLyrics('\n')).toEqual<Lyric>(null);
    expect(parseLyrics('BY:MT')).toEqual<Lyric>(null);
    expect(parseLyrics('BY:MT\nBY:MT')).toEqual<Lyric>(null);
    expect(parseLyrics('[ar:Beyond]')).toEqual<Lyric>([{ startTime: null, text: 'AR: Beyond' }]);
    expect(parseLyrics('[invalid]')).toEqual<Lyric>(null);
  });
  test('lyrics line', () => {
    expect(parseLyrics('Text', { keepPlainText: true })).toEqual<Lyric>([
      { startTime: null, text: 'Text' },
    ]);
    expect(parseLyrics('[02:00]词\n[02:01]\n')).toEqual<Lyric>([
      { startTime: 120, text: '词' },
      { startTime: 121, text: '' },
    ]);
    expect(parseLyrics('[02:01]\n')).toEqual<Lyric>(null);
    expect(parseLyrics('[02:01]编')).toEqual<Lyric>([{ startTime: 121, text: '编' }]);
    expect(parseLyrics('[02:01]编：xx')).toEqual<Lyric>([{ startTime: 121, text: '编: xx' }]);
    expect(parseLyrics('[02:01]编：', { lyricsTransform: 'Traditional' })).toEqual<Lyric>([
      { startTime: 121, text: '編:' },
    ]);
    expect(parseLyrics('[02:01]编：', { cleanLyrics: true })).toEqual<Lyric>(null);
  });
  test('only trailing punctuation is removed', () => {
    const text = (line: string) => parseLyrics(`[00:01]${line}`)?.[0].text;
    expect(text('Hello, world')).toBe('Hello, world');
    expect(text('Mr. Brown, hey?')).toBe('Mr. Brown, hey');
    expect(text('Oh!')).toBe('Oh');
    expect(text('你好，世界。')).toBe('你好, 世界');
  });
});

describe('format LRC time', () => {
  test('seconds do not reach 60', () => {
    expect(formatLRCTime(5.5)).toBe('00:05.50');
    expect(formatLRCTime(59.994)).toBe('00:59.99');
    expect(formatLRCTime(59.996)).toBe('01:00.00');
    expect(formatLRCTime(119.999)).toBe('02:00.00');
    expect(formatLRCTime(3661.239)).toBe('61:01.24');
  });
});

describe('matching track', () => {
  test('basic', async () => {
    const query = { name: '夜雪', artists: 'Dicky Cheung' };
    const songs: Song[] = [
      { id: 1, artists: [{ name: '张卫健', alias: [] }], name: '夜雪(Live)', album: { name: '' } },
      { id: 2, artists: [{ name: '张卫健', alias: [] }], name: '夜雪', album: { name: '' } },
    ];
    let search = '';
    const fetchSongList = async (s: string) => {
      if (!search) search = s;
      return songs;
    };
    const fetchTransName = async () => ({});
    const result = await matchingLyrics(query, { fetchSongList, fetchTransName });
    expect(search).toBe('张卫健 夜雪');
    expect(result.id).toBe(2);
  });
});
