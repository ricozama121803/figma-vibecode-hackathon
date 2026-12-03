// HOLOSTAGE virtual concert: API Gateway WebSocket -> this Lambda. Connections live in DynamoDB.
// Routes: $connect (register fan), $disconnect (remove), $default ({type:'hello'} -> roster, {type:'react', emoji} -> broadcast).
import { DynamoDBClient, PutItemCommand, DeleteItemCommand, ScanCommand } from '@aws-sdk/client-dynamodb'
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi'

const db = new DynamoDBClient({})
const TABLE = process.env.TABLE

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
  if (msg.type === 'react') await broadcast(api, { type: 'react', from: connectionId, emoji: clean(msg.emoji, 4, '✨') })
  else await broadcast(api, null, connectionId)
  return { statusCode: 200 }
}

async function broadcast(api, payload, you) {
  const { Items = [] } = await db.send(new ScanCommand({ TableName: TABLE }))
  const all = Items.map((i) => ({ id: i.id.S, name: i.name.S, seed: i.seed.S, device: i.device.S, ts: Number(i.ts.N) }))
    .sort((a, b) => a.ts - b.ts)
  // Spectators (e.g. the landing page's live counter) receive updates but don't appear in the crowd.
  const roster = all.filter((c) => c.device !== 'spectator')
  await Promise.all(all.map(async (c) => {
    const data = JSON.stringify(payload ?? { type: 'roster', roster, you: c.id })
    try {
      await api.send(new PostToConnectionCommand({ ConnectionId: c.id, Data: data }))
    } catch (e) {
      if (e.$metadata?.httpStatusCode === 410) await db.send(new DeleteItemCommand({ TableName: TABLE, Key: { id: { S: c.id } } }))
    }
  }))
}
