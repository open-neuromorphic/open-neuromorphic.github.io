"use strict";

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseShortsFeedXml, deriveShortTag, cleanShortTitle, fetchFeedWithRetry } = require('../fetchResearchShorts');

describe('fetchResearchShorts XML parser', () => {
  it('parses YouTube Shorts Atom feed entries and normalizes titles and tags', () => {
    const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <yt:videoId>97AB3K-gslE</yt:videoId>
    <title>Active Open-Source Neuromorphic Issues &amp; PRs | ONM #Shorts</title>
    <link rel="alternate" href="https://www.youtube.com/shorts/97AB3K-gslE"/>
    <published>2026-12-26T07:29:03+00:00</published>
    <media:group>
      <media:thumbnail url="https://i2.ytimg.com/vi/97AB3K-gslE/hqdefault.jpg" width="480" height="360"/>
    </media:group>
  </entry>
  <entry>
    <yt:videoId>CN0V_gBplOs</yt:videoId>
    <title>Neuromorphic Research Pulse | ONM Shorts</title>
    <published>2026-12-22T07:29:03+00:00</published>
  </entry>
</feed>`;

    const items = parseShortsFeedXml(sampleXml, 6);
    assert.equal(items.length, 2);
    assert.deepEqual(items[0], {
      video_id: '97AB3K-gslE',
      title: 'Active Open-Source Neuromorphic Issues & PRs',
      raw_title: 'Active Open-Source Neuromorphic Issues & PRs | ONM #Shorts',
      youtube_url: 'https://www.youtube.com/shorts/97AB3K-gslE',
      thumbnail_url: 'https://i2.ytimg.com/vi/97AB3K-gslE/hqdefault.jpg',
      portrait_thumbnail_url: 'https://i.ytimg.com/vi/97AB3K-gslE/maxresdefault.jpg',
      date: '2026-12-26',
      tag: 'Mission Board',
    });
    assert.equal(items[1].youtube_url, 'https://www.youtube.com/shorts/CN0V_gBplOs');
    assert.equal(items[1].thumbnail_url, 'https://i.ytimg.com/vi/CN0V_gBplOs/hqdefault.jpg');
    assert.equal(items[1].tag, 'Research Pulse');
    assert.equal(deriveShortTag('Weekly Ecosystem Update'), 'ONM Shorts');
    assert.equal(cleanShortTitle('Foo Bar | ONM #Shorts'), 'Foo Bar');
    assert.equal(cleanShortTitle('Top 5 Papers | Open Neuromorphic #Shorts'), 'Top 5 Papers');
  });
});

describe('fetchResearchShorts retry helper', () => {
  it('retries transient 503 responses and succeeds within maxAttempts', async () => {
    let calls = 0;
    const fakeFetch = async () => {
      calls += 1;
      if (calls < 3) {
        return { ok: false, status: 503, statusText: 'Service Unavailable' };
      }
      return { ok: true, status: 200, statusText: 'OK', text: async () => '<feed />' };
    };
    const xml = await fetchFeedWithRetry('https://example.test/feed.xml', {
      fetchImpl: fakeFetch,
      maxAttempts: 3,
      retryDelayMs: 0,
    });
    assert.equal(xml, '<feed />');
    assert.equal(calls, 3);
  });

  it('does not retry non-retryable 404 responses', async () => {
    let calls = 0;
    const fakeFetch = async () => {
      calls += 1;
      return { ok: false, status: 404, statusText: 'Not Found' };
    };
    await assert.rejects(
      () => fetchFeedWithRetry('https://example.test/feed.xml', {
        fetchImpl: fakeFetch,
        maxAttempts: 3,
        retryDelayMs: 0,
      }),
      /HTTP 404 Not Found/
    );
    assert.equal(calls, 1);
  });
});
