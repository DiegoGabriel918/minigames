import { Room } from "./types"

const globalForStore = globalThis as unknown as { __rooms: Map<string, Room> }
if (!globalForStore.__rooms) {
  globalForStore.__rooms = new Map()
}
const rooms = globalForStore.__rooms

function generateCode(): string {
  let code: string
  do {
    code = Math.floor(1000 + Math.random() * 9000).toString()
  } while (rooms.has(code))
  return code
}

export function createRoom(playerName: string, playerId: string): Room {
  const code = generateCode()
  const room: Room = {
    code,
    players: [{ id: playerId, name: playerName }],
    scores: { [playerId]: 0 },
    currentGame: null,
    gameState: null,
    createdAt: Date.now(),
  }
  rooms.set(code, room)
  return room
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(code)
}

export function joinRoom(code: string, playerName: string, playerId: string): Room | null {
  const room = rooms.get(code)
  if (!room) return null
  if (room.players.length >= 2) return null

  room.players.push({ id: playerId, name: playerName })
  room.scores[playerId] = 0
  return room
}

export function updateRoom(code: string, updater: (room: Room) => void): Room | null {
  const room = rooms.get(code)
  if (!room) return null
  updater(room)
  return room
}

// Cleanup old rooms every 30 minutes
setInterval(() => {
  const now = Date.now()
  for (const [code, room] of Array.from(rooms.entries())) {
    if (now - room.createdAt > 30 * 60 * 1000) {
      rooms.delete(code)
    }
  }
}, 30 * 60 * 1000)
