import { NextResponse } from "next/server"
import { getRoom, joinRoom } from "@/lib/store"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  const room = getRoom(code)
  if (!room) {
    return NextResponse.json({ error: "Sala não encontrada" }, { status: 404 })
  }
  return NextResponse.json(room)
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  const { playerName, playerId } = await request.json()

  if (!playerName || !playerId) {
    return NextResponse.json({ error: "Nome e ID são obrigatórios" }, { status: 400 })
  }

  const room = joinRoom(code, playerName, playerId)
  if (!room) {
    return NextResponse.json(
      { error: "Sala não encontrada ou cheia" },
      { status: 404 }
    )
  }
  return NextResponse.json(room)
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  const room = getRoom(code)
  if (!room) {
    return NextResponse.json({ error: "Sala não encontrada" }, { status: 404 })
  }
  room.currentGame = null
  room.gameState = null
  return NextResponse.json(room)
}
