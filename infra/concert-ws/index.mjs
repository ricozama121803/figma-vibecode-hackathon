// HOLOSTAGE live concerts: API Gateway WebSocket -> this Lambda. Connections + room state live in DynamoDB.
//
// Every connection belongs to a ROOM (a concert code from Supabase `concerts`, or "MAIN" for the landing counter).
// $connect ?room&name&seed&device[&token]
//   - unknown concert codes are rejected
//   - if `token` (a Supabase access token) belongs to the concert's host_id, the connection's role is "host"
// $default messages:
//   {type:'hello', avatar?, dance?} -> updates connection avatar/dance; room gets {type:'roster', roster, you, isHost, state}
//   {type:'react', emoji}             -> room gets {type:'react', from, emoji}
//   {type:'avatar', avatar}           -> updates avatar; room gets fresh roster
//   {type:'dance', move, syncGroup?}  -> updates dance/syncGroup; room gets fresh roster
//   {type:'light', color, effect}     -> audience-controlled stage lighting pulse
//   {type:'cheer', amount?}           -> audience virtual cheer boost
//   {type:'chat', channel, text, to?} -> room text chat, private rooms, and direct messages
//   {type:'rtc', to, signal}          -> WebRTC signaling relay for proximity voice chat
//   {type:'request'|'request_vote'|'request_clear'} -> song requests + upvotes
//   {type:'poll', action, ...}        -> live polls (DJ creates/closes; everyone votes)
//   {type:'battle', action, ...}      -> live dance battle state
//   {type:'stage', stage, performer?} -> HOST ONLY: updates custom 3D stage & performer
//   {type:'song', index}              -> HOST ONLY: room gets {type:'state', state}
//   {type:'playlist', url, mode?}     -> HOST ONLY: loads Spotify / YouTube / SoundCloud / audio
//   {type:'ad', action, ...}          -> HOST ONLY: DJ promos
//   {type:'lobby'}                    -> sender gets {type:'lobby', rooms}
import { DynamoDBClient, PutItemCommand, DeleteItemCommand, GetItemCommand, ScanCommand, UpdateItemCommand } from '@aws-sdk/client-dynamodb'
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
  } else if (msg.type === 'light') {
    const color = clean(msg.color, 20, '#d7ff54')
    const effect = clean(msg.effect, 20, 'wash')
    await broadcast(api, me.room, { type: 'light', from: connectionId, fromName: me.name, color, effect })
  } else if (msg.type === 'cheer') {
    await broadcast(api, me.room, { type: 'cheer', from: connectionId, fromName: me.name, amount: Math.min(25, Math.max(5, Number(msg.amount) || 12)) })
  } else if (msg.type === 'chat') {
    const text = clean(msg.text, 280, '')
    if (!text) return { statusCode: 200 }
    const payload = {
      type: 'chat',
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: connectionId,
      fromName: me.name,
      channel: clean(msg.channel, 24, 'floor'),
      to: msg.to ? clean(msg.to, 64, null) : null,
      text,
      ts: Date.now(),
    }
    if (payload.to) {
      await Promise.all([send(api, connectionId, payload), send(api, payload.to, payload)])
    } else {
      await broadcast(api, me.room, payload)
    }
  } else if (msg.type === 'rtc' && typeof msg.to === 'string' && msg.signal) {
    await send(api, msg.to, { type: 'rtc', from: connectionId, fromName: me.name, signal: msg.signal })
  } else if (msg.type === 'avatar') {
    await updateConnAttr(connectionId, { avatar: JSON.stringify(msg.avatar ?? {}).slice(0, 500) })
    await broadcastRoster(api, me.room)
  } else if (msg.type === 'dance') {
    await updateConnAttr(connectionId, {
      dance: clean(msg.move, 20, 'bounce'),
      syncGroup: clean(msg.syncGroup, 24, ''),
    })
    await broadcastRoster(api, me.room)
  } else if (msg.type === 'request' || msg.type === 'request_vote' || msg.type === 'request_clear') {
    const state = await getState(me.room)
    state.requests ??= []
    if (msg.type === 'request') {
      const title = clean(msg.title, 80, '')
      if (!title) return { statusCode: 200 }
      state.requests.unshift({
        id: Math.random().toString(36).slice(2, 10),
        title,
        artist: clean(msg.artist, 60, 'Request'),
        url: httpsUrl(msg.url),
        fromName: me.name,
        votes: [connectionId],
      })
      state.requests = state.requests.slice(0, 20)
    } else if (msg.type === 'request_vote') {
      const req = state.requests.find((r) => r.id === msg.id)
      if (!req) return { statusCode: 200 }
      req.votes ??= []
      if (req.votes.includes(connectionId)) req.votes = req.votes.filter((v) => v !== connectionId)
      else req.votes.push(connectionId)
    } else if (msg.type === 'request_clear') {
      if (me.role !== 'host') {
        await send(api, connectionId, { type: 'denied', reason: 'Only the DJ can clear song requests.' })
        return { statusCode: 200 }
      }
      state.requests = state.requests.filter((r) => r.id !== msg.id)
    }
    await saveState(me.room, state)
    await broadcast(api, me.room, { type: 'state', state })
  } else if (msg.type === 'poll') {
    const state = await getState(me.room)
    if (msg.action === 'create') {
      if (me.role !== 'host') {
        await send(api, connectionId, { type: 'denied', reason: 'Only the DJ can launch a poll.' })
        return { statusCode: 200 }
      }
      const question = clean(msg.question, 90, '')
      const opts = Array.isArray(msg.options) ? msg.options.map((o) => clean(o, 40, '')).filter(Boolean).slice(0, 4) : []
      if (!question || opts.length < 2) return { statusCode: 200 }
      state.poll = {
        id: Math.random().toString(36).slice(2, 10),
        question,
        open: true,
        options: opts.map((label, idx) => ({ id: `opt-${idx}`, label, votes: [] })),
      }
    } else if (msg.action === 'vote' && state.poll?.open) {
      for (const opt of state.poll.options) {
        opt.votes = (opt.votes ?? []).filter((v) => v !== connectionId)
        if (opt.id === msg.optionId) opt.votes.push(connectionId)
      }
    } else if (msg.action === 'close' && state.poll) {
      if (me.role !== 'host') {
        await send(api, connectionId, { type: 'denied', reason: 'Only the DJ can close the poll.' })
        return { statusCode: 200 }
      }
      state.poll.open = false
    } else {
      return { statusCode: 200 }
    }
    await saveState(me.room, state)
    await broadcast(api, me.room, { type: 'state', state })
  } else if (msg.type === 'battle') {
    const state = await getState(me.room)
    if (msg.action === 'start') {
      state.battle = {
        id: Math.random().toString(36).slice(2, 9),
        p1: { name: me.name, score: 1 },
        p2: { name: clean(msg.opponentName, 24, 'Crowd'), score: 1 },
        endsAt: Date.now() + 15000,
      }
    } else if (msg.action === 'tap' && state.battle && Date.now() < state.battle.endsAt) {
      if (msg.side === 'p2') state.battle.p2.score += 1
      else state.battle.p1.score += 1
    } else if (msg.action === 'end') {
      state.battle = null
    } else {
      return { statusCode: 200 }
    }
    await saveState(me.room, state)
    await broadcast(api, me.room, { type: 'state', state })
  } else if (msg.type === 'lobby') {
    await send(api, connectionId, { type: 'lobby', rooms: await lobby() })
  } else if (msg.type === 'song' || msg.type === 'playlist' || msg.type === 'ad' || msg.type === 'stage') {
    if (me.role !== 'host') {
      await send(api, connectionId, { type: 'denied', reason: 'Only this concert’s DJ can change the stage or music.' })
      return { statusCode: 200 }
    }
    const state = await getState(me.room)
    if (msg.type === 'song') {
      const index = Number(msg.index)
      if (!state.playlist || !Number.isInteger(index) || index < 0 || index >= state.playlist.tracks.length) return { statusCode: 200 }
      state.index = index
    } else if (msg.type === 'stage') {
      if (msg.stage) state.stage = msg.stage
      if (msg.performer) state.performer = msg.performer
    } else if (msg.type === 'ad') {
      const err = applyAd(state, msg)
      if (err) {
        await send(api, connectionId, { type: 'error', reason: err })
        return { statusCode: 200 }
      }
    } else {
      try {
        const loaded = await loadMusic(msg.url)
        if (msg.mode === 'append' && state.playlist) {
          state.playlist.tracks = [...state.playlist.tracks, ...loaded.tracks].slice(0, 200)
          if (state.playlist.kind !== 'queue') state.playlist = { ...state.playlist, kind: 'queue', name: `${state.playlist.name} + more` }
        } else {
          state.playlist = loaded
          state.index = 0
        }
      } catch (e) {
        await send(api, connectionId, { type: 'error', reason: e.message || 'Could not load that link.' })
        return { statusCode: 200 }
      }
    }
    await saveState(me.room, state)
    await broadcast(api, me.room, { type: 'state', state })
    if (msg.type === 'song' || msg.type === 'playlist') await broadcastLobby(api)
  } else {
    if (msg.avatar || msg.dance || msg.syncGroup !== undefined) {
      await updateConnAttr(connectionId, {
        ...(msg.avatar ? { avatar: JSON.stringify(msg.avatar).slice(0, 500) } : {}),
        ...(msg.dance ? { dance: clean(msg.dance, 20, 'bounce') } : {}),
        ...(msg.syncGroup !== undefined ? { syncGroup: clean(msg.syncGroup, 24, '') } : {}),
      })
    }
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

// ---------- Music sources (all public, no API keys) ----------
const UA = { 'User-Agent': 'Mozilla/5.0 (HOLOSTAGE)', 'Accept-Language': 'en' }
const cut = (v, n = 120) => String(v ?? '').slice(0, n)
async function loadMusic(url) {
  const s = String(url || '').trim()
  if (/spotify/.test(s)) return loadSpotify(s)
  if (/youtube\.com|youtu\.be/.test(s)) return loadYouTube(s)
  if (/soundcloud\.com/.test(s)) return loadSoundCloud(s)
  if (/^https:\/\/\S+\.(mp3|m4a|aac|ogg|oga|opus|wav|flac)(\?\S*)?$/i.test(s)) {
    const file = decodeURIComponent(s.split('?')[0].split('/').pop()).replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ')
    return { kind: 'audio', id: s, name: cut(file), cover: null, tracks: [{ src: 'audio', uri: s, title: cut(file), artist: new URL(s).hostname }] }
  }
  throw new Error('Paste a Spotify, YouTube or SoundCloud link, or a direct https link to an audio file.')
}

async function loadYouTube(s) {
  const u = new URL(s.startsWith('http') ? s : `https://${s}`)
  const vid = u.hostname.includes('youtu.be') ? u.pathname.slice(1, 12) : u.searchParams.get('v') || u.pathname.match(/\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1]
  const list = u.searchParams.get('list')
  if (list && !vid) {
    const r = await fetch(`https://www.youtube.com/playlist?list=${encodeURIComponent(list)}&hl=en`, { headers: UA })
    const html = r.ok ? await r.text() : ''
    const tracks = []
    const seen = new Set()
    const add = (id, title, artist) => {
      if (!/^[\w-]{11}$/.test(id ?? '') || seen.has(id) || tracks.length >= 100) return
      seen.add(id)
      tracks.push({ src: 'youtube', uri: id, title: cut(title || 'YouTube video'), artist: cut(artist) })
    }
    let data = null
    try {
      data = JSON.parse(html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/)?.[1] ?? 'null')
    } catch {}
    ;(function walk(o) {
      if (!o || typeof o !== 'object') return
      const pv = o.playlistVideoRenderer
      if (pv) add(pv.videoId, pv.title?.runs?.[0]?.text, pv.shortBylineText?.runs?.[0]?.text)
      const lv = o.lockupViewModel
      if (lv?.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
        const md = lv.metadata?.lockupMetadataViewModel
        add(lv.contentId, md?.title?.content, md?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0]?.text?.content)
      }
      for (const k in o) walk(o[k])
    })(data)
    if (!tracks.length) throw new Error('Couldn’t read that YouTube playlist. Is it public? You can also add single videos.')
    const title = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1] ?? 'YouTube playlist'
    return { kind: 'youtube-playlist', id: list, name: cut(title), cover: `https://i.ytimg.com/vi/${tracks[0].uri}/hqdefault.jpg`, tracks }
  }
  if (!vid || !/^[\w-]{11}$/.test(vid)) throw new Error('That doesn’t look like a YouTube video or playlist link.')
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${vid}`)}`, { headers: UA })
  if (!r.ok) throw new Error('YouTube didn’t return that video. Is it public and embeddable?')
  const o = await r.json()
  return { kind: 'youtube', id: vid, name: cut(o.title), cover: o.thumbnail_url ?? null, tracks: [{ src: 'youtube', uri: vid, title: cut(o.title), artist: cut(o.author_name) }] }
}

async function loadSoundCloud(s) {
  const r = await fetch(`https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(s)}`, { headers: UA })
  if (!r.ok) throw new Error('SoundCloud didn’t return that link. Is it public?')
  const o = await r.json()
  const title = String(o.title ?? 'SoundCloud').replace(new RegExp(` by ${String(o.author_name ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), '')
  const cleanUrl = s.split('?')[0]
  return { kind: 'soundcloud', id: cleanUrl, name: cut(title), cover: o.thumbnail_url ?? null, tracks: [{ src: 'soundcloud', uri: cleanUrl, title: cut(title), artist: cut(o.author_name) }] }
}

async function loadSpotify(url) {
  const s = String(url || '')
  const m = s.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|artist|track)\/([A-Za-z0-9]{22})/) || s.match(/spotify:(playlist|album|artist|track):([A-Za-z0-9]{22})/)
  if (!m) throw new Error('Paste a Spotify playlist, album, artist or track link.')
  const [, kind, id] = m
  const r = await fetch(`https://open.spotify.com/embed/${kind}/${id}`, { headers: { 'User-Agent': 'Mozilla/5.0 (HOLOSTAGE)' } })
  if (!r.ok) throw new Error('Spotify didn’t return that playlist. Is it public?')
  const html = await r.text()
  const nd = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  const entity = nd && JSON.parse(nd[1])?.props?.pageProps?.state?.data?.entity
  const list = kind === 'track' && entity ? [{ uri: entity.uri, title: entity.name ?? entity.title, subtitle: (entity.artists ?? []).map((a) => a.name).join(', ') }] : entity?.trackList ?? []
  const tracks = list
    .filter((t) => typeof t.uri === 'string' && t.uri.startsWith('spotify:track:'))
    .slice(0, 100)
    .map((t) => ({ src: 'spotify', uri: t.uri, title: cut(t.title), artist: cut(t.subtitle) }))
  if (!tracks.length) throw new Error('No playable tracks found in that link.')
  const cover = entity?.coverArt?.sources?.[0]?.url ?? null
  return { kind, id, name: String(entity?.name ?? entity?.title ?? 'Playlist').slice(0, 120), cover, tracks }
}

// ---------- DynamoDB helpers ----------
async function getConnection(id) {
  const { Item } = await db.send(new GetItemCommand({ TableName: TABLE, Key: { id: { S: id } } }))
  return Item ? { id, room: Item.room?.S ?? MAIN, role: Item.role?.S ?? 'fan', name: Item.name?.S ?? 'Fan' } : null
}
async function updateConnAttr(id, attrs) {
  const entries = Object.entries(attrs).filter(([, v]) => v !== undefined)
  if (!entries.length) return
  const names = {}
  const values = {}
  const sets = []
  entries.forEach(([k, v], i) => {
    names[`#k${i}`] = k
    values[`:v${i}`] = { S: String(v) }
    sets.push(`#k${i} = :v${i}`)
  })
  await db.send(new UpdateItemCommand({
    TableName: TABLE,
    Key: { id: { S: id } },
    UpdateExpression: `SET ${sets.join(', ')}`,
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
  }))
}
async function getState(room) {
  const { Item } = await db.send(new GetItemCommand({ TableName: TABLE, Key: stateKey(room) }))
  try { return Item ? JSON.parse(Item.data.S) : { playlist: null, index: 0 } } catch { return { playlist: null, index: 0 } }
}
async function saveState(room, state) {
  await db.send(new PutItemCommand({ TableName: TABLE, Item: { ...stateKey(room), room: { S: `__${room}` }, data: { S: JSON.stringify(state) } } }))
}
async function roomConnections(room) {
  const { Items = [] } = await db.send(new ScanCommand({
    TableName: TABLE,
    FilterExpression: '#r = :r',
    ExpressionAttributeNames: { '#r': 'room' },
    ExpressionAttributeValues: { ':r': { S: room } },
  }))
  return Items.map((i) => {
    let avatar = null
    try { avatar = i.avatar?.S ? JSON.parse(i.avatar.S) : null } catch {}
    return {
      id: i.id.S,
      name: i.name?.S,
      seed: i.seed?.S,
      device: i.device?.S,
      role: i.role?.S ?? 'fan',
      avatar,
      dance: i.dance?.S ?? undefined,
      syncGroup: i.syncGroup?.S ?? undefined,
      ts: Number(i.ts?.N ?? 0),
    }
  }).sort((a, b) => a.ts - b.ts)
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
  const roster = all
    .filter((c) => c.role !== 'spectator')
    .map(({ id, name, seed, device, role, avatar, dance, syncGroup }) => ({
      id,
      name,
      seed,
      device,
      host: role === 'host',
      avatar,
      dance,
      syncGroup,
    }))
  await Promise.all(all.map((c) => send(api, c.id, { type: 'roster', roster, you: c.id, isHost: c.role === 'host', state })))
  if (room !== MAIN) await broadcastLobby(api)
}

async function broadcastLobby(api) {
  const mainConns = await roomConnections(MAIN)
  if (!mainConns.length) return
  const rooms = await lobby()
  await Promise.all(mainConns.map((c) => send(api, c.id, { type: 'lobby', rooms })))
}
