/**
 * Local GraphQL mock for Meetup API responses used by Astro SSG / preview.
 * The live Meetup schema has drifted; this keeps homepage & events renderable
 * for theme / a11y e2e without depending on the remote API.
 */
import { createServer } from 'node:http';

const PORT = Number(process.env.MEETUP_MOCK_PORT || 4400);

const event = (id, title, dateTime) => ({
  id,
  title,
  eventUrl: `https://www.meetup.com/romajs/events/${id}/`,
  description: '<p>Event description</p>',
  imageUrl: 'https://secure.meetupstatic.com/photos/event/1/2/3/event_1.jpeg',
  dateTime,
  duration: 'PT2H',
  host: { id: '1', name: 'RomaJS' },
  images: [],
  group: { id: '19086109', name: 'RomaJS', urlname: 'RomaJS' },
  venue: { id: '1', name: 'Spazio Millepiani', lat: 41.86, lng: 12.47 },
});

const upcoming = [
  event(
    '300000001',
    'The Future of JavaScript: Signals Everywhere',
    '2026-01-15T19:00:00+01:00'
  ),
];
const past = [
  event(
    '200000002',
    'Design systems con web components',
    '2025-11-20T19:00:00+01:00'
  ),
  event(
    '200000001',
    'Astro e isole di idratazione',
    '2025-10-16T19:00:00+01:00'
  ),
];

const server = createServer((req, res) => {
  if (req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('meetup graphql mock ok');
    return;
  }

  let raw = '';
  req.on('data', (chunk) => {
    raw += chunk;
  });
  req.on('end', () => {
    let body = {};
    try {
      body = JSON.parse(raw || '{}');
    } catch {
      body = {};
    }
    const query = body.query || '';
    let data = {};

    if (query.includes('upcomingEvents')) {
      data = {
        groupByUrlname: {
          upcomingEvents: { edges: upcoming.map((node) => ({ node })) },
        },
      };
    } else if (query.includes('pastEvents') && query.includes('count')) {
      data = { groupByUrlname: { pastEvents: { count: past.length } } };
    } else if (query.includes('pastEvents')) {
      data = {
        groupByUrlname: {
          pastEvents: { edges: past.map((node) => ({ node })) },
        },
      };
    } else if (query.includes('event(')) {
      data = { event: past[0] };
    } else {
      data = {
        groupByUrlname: { id: '19086109', name: 'RomaJS', urlname: 'RomaJS' },
      };
    }

    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ data }));
  });
});

server.listen(PORT, () => {
  console.log(`meetup mock on http://localhost:${PORT}`);
});
