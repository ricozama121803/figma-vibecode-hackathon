// HOLOSTAGE virtual concert: API Gateway WebSocket -> this Lambda. Connections live in DynamoDB.
// Routes: $connect (register fan), $disconnect (remove), $default:
//   {type:'hello'}        -> broadcast {type:'roster', roster, you, song}
//   {type:'react', emoji} -> broadcast {type:'react', from, emoji}
//   {type:'song', index}  -> HOST ONLY (device === 'desktop'): set the current song, broadcast {type:'song', index}
// Shared state lives in the same table under ids starting with "__" (never shown as fans).
import { DynamoDBClient, PutItemCommand, DeleteItemCommand, GetItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb'
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'

const db = new DynamoDBClient({})
const TABLE = process.env.TABLE
const SONG_KEY = { id: { S: '__song' } }
const SETLIST_LEN = 5

const clean = (v, n, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d)

export const handler = async (event) => {
  const { routeKey, connectionId, domainName, stage } = event.requestContext
  const api = new ApiGatewayManagementApiClient({ endpoint: `https://${domainName}/${stage}` })

  if (routeKey === '$connect') {
    const q = event.queryStringParameters || {}
    await db.send(new PutItemCommand({
      TableName: TABLE,
      Item: {
        id: { S: connectionId },
        name: { S: clean(q.name, 24, 'Fan') },
        seed: { S: clean(q.seed, 64, connectionId) },
        device: { S: clean(q.device, 12, 'web') },
        ts: { N: String(Date.now()) },
        ttl: { N: String(Math.floor(Date.now() / 1000) + 6 * 3600) },
      },
    }))
    return { statusCode: 200 }
  }

  if (routeKey === '$disconnect') {
    await db.send(new DeleteItemCommand({ TableName: TABLE, Key: { id: { S: connectionId } } }))
    await broadcast(api)
    return { statusCode: 200 }
  }

  let msg = {}
  try { msg = JSON.parse(event.body || '{}') } catch {}

  if (msg.type === 'react') {
    await broadcast(api, { type: 'react', from: connectionId, emoji: clean(msg.emoji, 4, '✨') })
  } else if (msg.type === 'song') {
    // Only the desktop venue screen (host) may change the song. Phones that scanned in are rejected.
    const { Item } = await db.send(new GetItemCommand({ TableName: TABLE, Key: { id: { S: connectionId } } }))
    const index = Number(msg.index)
    if (Item?.device?.S === 'desktop' && Number.isInteger(index) && index >= 0 && index < SETLIST_LEN) {
      await db.send(new PutItemCommand({ TableName: TABLE, Item: { ...SONG_KEY, song: { N: String(index) } } }))
      await broadcast(api, { type: 'song', index })
    } else {
      await send(api, connectionId, { type: 'denied', reason: 'Only the venue screen can change the song.' })
    }
  } else {
    await broadcast(api)
  }
  return { statusCode: 200 }
}

async function send(api, id, payload) {
  try {
    await api.send(new PostToConnectionCommand({ ConnectionId: id, Data: JSON.stringify(payload) }))
  } catch (e) {
    if (e.$metadata?.httpStatusCode === 410) await db.send(new DeleteItemCommand({ TableName: TABLE, Key: { id: { S: id } } }))
  }
}

async function broadcast(api, payload) {
  const { Items = [] } = await db.send(new ScanCommand({ TableName: TABLE }))
  const song = Number(Items.find((i) => i.id.S === '__song')?.song?.N ?? 0)
  const all = Items.filter((i) => !i.id.S.startsWith('__'))
    .map((i) => ({ id: i.id.S, name: i.name.S, seed: i.seed.S, device: i.device.S, ts: Number(i.ts.N) }))
    .sort((a, b) => a.ts - b.ts)
  // Spectators (e.g. the landing page's live counter) receive updates but don't appear in the crowd.
  const roster = all.filter((c) => c.device !== 'spectator')
  await Promise.all(all.map((c) => send(api, c.id, payload ?? { type: 'roster', roster, you: c.id, song })))
}
