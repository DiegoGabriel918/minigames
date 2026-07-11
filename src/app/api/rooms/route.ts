import { NextResponse } from "next/server"
import { createRoom } from "@/lib/store"

export async function POST(request: Request) {
  const { playerName, playerId } = await request.json()

  if (!playerName || !playerId) {
    return NextResponse.json({ error: "Nome e ID são obrigatórios" }, { status: 400 })
  }

  const room = createRoom(playerName, playerId)
  return NextResponse.json(room)
}
