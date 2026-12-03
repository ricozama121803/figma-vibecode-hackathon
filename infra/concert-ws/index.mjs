// HOLOSTAGE live concerts: API Gateway WebSocket -> this Lambda. Connections + room state live in DynamoDB.
//
// Every connection belongs to a ROOM (a concert code from Supabase `concerts`, or "MAIN" for the landing counter).
// $connect ?room&name&seed&device[&token]
//   - unknown concert codes are rejected
//   - if `token` (a Supabase access token) belongs to the concert's host_id, the connection's role is "host"
// $default messages:
//   {type:'hello'}             -> room gets {type:'roster', roster, you, isHost, state}
//   {type:'react', emoji}      -> room gets {type:'react', from, emoji}
//   {type:'song', index}       -> HOST ONLY: room gets {type:'state', state}
//   {type:'playlist', url}     -> HOST ONLY: loads a Spotify playlist/album/artist, room gets {type:'state', state}
//   {type:'ad', action, ...}   -> HOST ONLY: add / remove / show (15s spotlight) / ticker on-off for DJ promos
//   {type:'lobby'}             -> sender gets {type:'lobby', rooms} (live concerts). MAIN connections also get
//                                 a fresh lobby whenever any room's crowd changes.
//   anything host-only from a non-host -> sender gets {type:'denied', reason}
// Rooms are isolated: broadcasts only reach connections in the same room, and only that concert's host can DJ it.
import { DynamoDBClient, PutItemCommand, DeleteItemCommand, GetItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb'
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'

const db = new DynamoDBClient({})
const TABLE = process.env.TABLE
const SB_URL = process.env.SUPABASE_URL
const SB_KEY = process.env.SUPABASE_ANON_KEY // public anon key: only used to read public rows + verify tokens
const MAIN = 'MAIN'

const clean = (v, n, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d)
const stateKey = (room) => ({ id: { S: `__state#${room}` } })

export const handler = async (event) => {
  const { routeKey, connectionId, domainName, stage } = event.requestContext
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` })

  if (routeKey === '$connect') {
    const q = event.queryStringParameters || {}
    const room = clean(q.room, 8, MAIN).toUpperCase()
    const device = clean(q.device, 12, 'web')
    let role = device === 'spectator' ? 'spectator' : 'fan'
    if (room !== MAIN) {
      const concert = await getConcert(room)
      if (!concert) return { statusCode: 404, body: 'Concert not found' }
      if (q.token && (await userId(q.token)) === concert.host_id) role = 'host'
    }
    await db.send(new PutItemCommand({
      TableName: TABLE,
      Item: {
        id: { S: connectionId },
        room: { S: room },
        role: { S: role },
        name: { S: clean(q.name, 24, 'Fan') },
        seed: { S: clean(q.seed, 64, connectionId) },
        device: { S: device },
        ts: { N: String(Date.now()) },
        ttl: { N: String(Math.floor(Date.now() / 1000) + 6 * 3600) },
      },
    }))
    return { statusCode: 200 }
  }

  const me = await getConnection(connectionId)

  if (routeKey === '$disconnect') {
    await db.send(new DeleteItemCommand({ TableName: TABLE, Key: { id: { S: connectionId } } }))
    if (me) await broadcastRoster(api, me.room)
    return { statusCode: 200 }
  }
  if (!me) return { statusCode: 200 }

  let msg = {}
  try { msg = JSON.parse(event.body || '{}') } catch {}

  if (msg.type === 'react') {
    await broadcast(api, me.room, { type: 'react', from: connectionId, emoji: clean(msg.emoji, 4, '✨') })
  } else if (msg.type === 'lobby') {
    await send(api, connectionId, { type: 'lobby', rooms: await lobby() })
  } else if (msg.type === 'song' || msg.type === 'playlist' || msg.type === 'ad') {
    if (me.role !== 'host') {
      await send(api, connectionId, { type: 'denied', reason: 'Only this concert’s DJ can change the music.' })
      return { statusCode: 200 }
    }
    const state = await getState(me.room)
    if (msg.type === 'song') {
      const index = Number(msg.index)
      if (!state.playlist || !Number.isInteger(index) || index < 0 || index >= state.playlist.tracks.length) return { statusCode: 200 }
      state.index = index
    } else if (msg.type === 'ad') {
      const err = applyAd(state, msg)
      if (err) {
        await send(api, connectionId, { type: 'error', reason: err })
        return { statusCode: 200 }
      }
    } else {
      try {
        state.playlist = await loadSpotify(msg.url)
        state.index = 0
      } catch (e) {
        await send(api, connectionId, { type: 'error', reason: e.message || 'Could not load that Spotify link.' })
        return { statusCode: 200 }
      }
    }
    await db.send(new PutItemCommand({ TableName: TABLE, Item: { ...stateKey(me.room), room: { S: `__${me.room}` }, data: { S: JSON.stringify(state) } } }))
    await broadcast(api, me.room, { type: 'state', state })
    if (msg.type !== 'ad') await broadcastLobby(api)
  } else {
    await broadcastRoster(api, me.room)
  }
  return { statusCode: 200 }
}

// ---------- Supabase ----------
async function userId(token) {
  try {
    const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${token}` } })
    return r.ok ? (await r.json()).id : null
  } catch {
    return null
  }
}
async function getConcert(code) {
  if (!/^[A-Z0-9]{4,8}$/.test(code)) return null
  const r = await fetch(`${SB_URL}/rest/v1/concerts?code=eq.${code}&select=host_id,title`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } })
  if (!r.ok) return null
  return (await r.json())[0] ?? null
}

// ---------- Spotify (public embed data; no API key needed) ----------
async function loadSpotify(url) {
  const s = String(url || '')
  const m = s.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|artist)\/([A-Za-z0-9]{22})/) || s.match(/spotify:(playlist|album|artist):([A-Za-z0-9]{22})/)
  if (!m) throw new Error('Paste a Spotify playlist, album or artist link.')
  const [, kind, id] = m
  const r = await fetch(`https://open.spotify.com/embed/${kind}/${id}`, { headers: { 'User-Agent': 'Mozilla/5.0 (HOLOSTAGE)' } })
  if (!r.ok) throw new Error('Spotify didn’t return that playlist. Is it public?')
  const html = await r.text()
  const nd = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  const entity = nd && JSON.parse(nd[1])?.props?.pageProps?.state?.data?.entity
  const tracks = (entity?.trackList ?? [])
    .filter((t) => typeof t.uri === 'string' && t.uri.startsWith('spotify:track:'))
    .slice(0, 100)
    .map((t) => ({ uri: t.uri, title: String(t.title ?? '').slice(0, 120), artist: String(t.subtitle ?? '').slice(0, 120) }))
  if (!tracks.length) throw new Error('No playable tracks found in that link.')
  const cover = entity?.coverArt?.sources?.[0]?.url ?? null
  return { kind, id, name: String(entity?.name ?? entity?.title ?? 'Playlist').slice(0, 120), cover, tracks }
}

// ---------- DynamoDB helpers ----------
async function getConnection(id) {
  const { Item } = await db.send(new GetItemCommand({ TableName: TABLE, Key: { id: { S: id } } }))
  return Item ? { id, room: Item.room?.S ?? MAIN, role: Item.role?.S ?? 'fan' } : null
}
async function getState(room) {
  const { Item } = await db.send(new GetItemCommand({ TableName: TABLE, Key: stateKey(room) }))
  try { return Item ? JSON.parse(Item.data.S) : { playlist: null, index: 0 } } catch { return { playlist: null, index: 0 } }
}
async function roomConnections(room) {
  const { Items = [] } = await db.send(new ScanCommand({
    TableName: TABLE,
    FilterExpression: '#r = :r',
    ExpressionAttributeNames: { '#r': 'room' },
    ExpressionAttributeValues: { ':r': { S: room } },
  }))
  return Items.map((i) => ({ id: i.id.S, name: i.name?.S, seed: i.seed?.S, device: i.device?.S, role: i.role?.S ?? 'fan', ts: Number(i.ts?.N ?? 0) }))
    .sort((a, b) => a.ts - b.ts)
}
async function send(api, id, payload) {
  try {
    await api.send(new PostToConnectionCommand({ ConnectionId: id, Data: JSON.stringify(payload) }))
  } catch (e) {
    if (e.$metadata?.httpStatusCode === 410) await db.send(new DeleteItemCommand({ TableName: TABLE, Key: { id: { S: id } } }))
  }
}
async function broadcast(api, room, payload) {
  const all = await roomConnections(room)
  await Promise.all(all.map((c) => send(api, c.id, payload)))
}
// ---------- DJ promos ----------
const httpsUrl = (v) => (typeof v === 'string' && /^https:\/\/[^\s"'<>]{3,300}$/.test(v.trim()) ? v.trim() : null)
function applyAd(state, msg) {
  state.ads ??= []
  if (msg.action === 'add') {
    const text = clean(msg.ad?.text, 60, '')
    if (!text) return 'A promo needs a headline.'
    if (state.ads.length >= 10) return 'Max 10 promos per concert. Remove one first.'
    if (msg.ad?.url && !httpsUrl(msg.ad.url)) return 'Links must start with https://'
    if (msg.ad?.image && !httpsUrl(msg.ad.image)) return 'Image links must start with https://'
    state.ads.push({ id: Math.random().toString(36).slice(2, 10), text, sub: clean(msg.ad?.sub, 120, ''), url: httpsUrl(msg.ad?.url), image: httpsUrl(msg.ad?.image) })
  } else if (msg.action === 'remove') {
    state.ads = state.ads.filter((a) => a.id !== msg.id)
    if (state.spotlight?.id === msg.id) state.spotlight = null
  } else if (msg.action === 'show') {
    if (!state.ads.some((a) => a.id === msg.id)) return 'That promo no longer exists.'
    state.spotlight = { id: msg.id, until: Date.now() + 15000 }
  } else if (msg.action === 'ticker') {
    state.ticker = !!msg.on
  } else return 'Unknown promo action.'
  return null
}

// ---------- Live concerts (lobby) ----------
async function lobby() {
  const { Items = [] } = await db.send(new ScanCommand({ TableName: TABLE }))
  const rooms = new Map()
  for (const i of Items) {
    const room = i.room?.S
    if (!room || room === MAIN || room.startsWith('__') || i.role?.S === 'spectator') continue
    const r = rooms.get(room) ?? { code: room, fans: 0, dj: false }
    if (i.role?.S === 'host') r.dj = true
    else r.fans++
    rooms.set(room, r)
  }
  const live = [...rooms.values()].filter((r) => r.dj)
  if (!live.length) return []
  const codes = live.map((r) => r.code).join(',')
  const res = await fetch(`${SB_URL}/rest/v1/concerts?code=in.(${codes})&select=code,title`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } })
  const titles = new Map((res.ok ? await res.json() : []).map((c) => [c.code, c.title]))
  const states = await Promise.all(live.map((r) => getState(r.code)))
  return live
    .filter((r) => titles.has(r.code))
    .map((r, i) => {
      const st = states[i]
      const t = st.playlist?.tracks?.[st.index]
      return { code: r.code, title: titles.get(r.code), fans: r.fans, track: t ? { title: t.title, artist: t.artist } : null, cover: st.playlist?.cover ?? null }
    })
    .sort((a, b) => b.fans - a.fans)
}

async function broadcastRoster(api, room) {
  const [all, state] = await Promise.all([roomConnections(room), room === MAIN ? null : getState(room)])
  // Spectators (e.g. the landing page counter) get updates but aren't shown in the crowd.
  const roster = all.filter((c) => c.role !== 'spectator').map(({ id, name, seed, device, role }) => ({ id, name, seed, device, host: role === 'host' }))
  await Promise.all(all.map((c) => send(api, c.id, { type: 'roster', roster, you: c.id, isHost: c.role === 'host', state })))
  // Keep the landing page's "Live now" list fresh.
  if (room !== MAIN) await broadcastLobby(api)
}

async function broadcastLobby(api) {
  const mainConns = await roomConnections(MAIN)
  if (!mainConns.length) return
  const rooms = await lobby()
  await Promise.all(mainConns.map((c) => send(api, c.id, { type: 'lobby', rooms })))
}
