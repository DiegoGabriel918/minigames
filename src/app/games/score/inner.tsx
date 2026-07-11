"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { Room, ScoreGame } from "@/lib/types"
import ScoreBoard from "@/components/ScoreBoard"

export default function ScoreGameInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roomCode = searchParams.get("room") || ""
  const playerId = searchParams.get("player") || ""
  const [room, setRoom] = useState<Room | null>(null)
  const [secretNumber, setSecretNumber] = useState("")
  const [hint, setHint] = useState("")
  const [guess, setGuess] = useState("")
  const [feedback, setFeedback] = useState<{ text: string; type: "exact" | "close" | "wrong" } | null>(null)

  const fetchRoom = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomCode}`)
      if (res.ok) {
        const data = await res.json()
        setRoom(data)
      }
    } catch {}
  }, [roomCode])

  useEffect(() => {
    const interval = setInterval(fetchRoom, 2000)
    return () => clearInterval(interval)
  }, [fetchRoom])

  if (!room || !room.gameState) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-white/60 text-lg">Carregando jogo...</div>
      </main>
    )
  }

  const gs = room.gameState
  const data = gs.data as ScoreGame
  const isSetter = data.guesserId !== playerId

  async function setNumberAction() {
    const num = parseInt(secretNumber)
    if (isNaN(num) || num < 1 || num > 10 || !hint.trim()) return
    await fetch(`/api/rooms/${roomCode}/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_number", number: num, hint: hint.trim() }),
    })
    setSecretNumber("")
    setHint("")
    fetchRoom()
  }

  async function guessAction() {
    const num = parseInt(guess)
    if (isNaN(num) || num < 1 || num > 10) return
    const res = await fetch(`/api/rooms/${roomCode}/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "guess", number: num, playerId }),
    })
    const result = await res.json()
    const resultType = result.guessResult as "exact" | "close" | "wrong"
    let text = ""
    if (resultType === "exact") text = `Exato! +${result.points} pontos!`
    else if (resultType === "close") text = `Quase! +${result.points} ponto!`
    else text = "Errado!"

    setFeedback({ text, type: resultType })
    setGuess("")
    setTimeout(() => {
      setFeedback(null)
      fetchRoom()
    }, 2000)
  }

  async function backToLobby() {
    await fetch(`/api/rooms/${roomCode}`, { method: "PATCH" })
    router.push(`/room/${roomCode}?player=${playerId}`)
  }

  return (
    <main className="min-h-screen p-4">
      <div className="max-w-2xl mx-auto pt-8">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={backToLobby}
            className="text-white/60 hover:text-white text-sm"
          >
            Voltar
          </button>
          <h1 className="text-2xl font-bold text-white">Jogo da Nota</h1>
          <div className="w-16" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 flex justify-between items-center">
              <span className="text-white/60">Rodada</span>
              <span className="text-white font-bold text-lg">
                {data.round}/{data.totalRounds}
              </span>
            </div>

            {data.lastGuess && (
              <div
                className={`p-4 rounded-xl border ${
                  data.lastGuess.result === "exact"
                    ? "bg-green-500/20 border-green-500/40"
                    : data.lastGuess.result === "close"
                    ? "bg-yellow-500/20 border-yellow-500/40"
                    : "bg-red-500/20 border-red-500/40"
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-white/80">
                    Ultimo chute: <strong>{data.lastGuess.number}</strong>
                  </span>
                  <span className="text-white font-bold">
                    {data.lastGuess.result === "exact"
                      ? "Exato!"
                      : data.lastGuess.result === "close"
                      ? "Perto!"
                      : "Longe"}
                  </span>
                </div>
              </div>
            )}

            {isSetter && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                <h2 className="text-lg font-bold text-white">Defina o numero secreto</h2>
                <p className="text-sm text-white/60">
                  Escolha um numero de 1 a 10 e de uma dica
                </p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={secretNumber}
                    onChange={(e) => setSecretNumber(e.target.value)}
                    placeholder="1-10"
                    className="w-24 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white text-center placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <input
                    type="text"
                    value={hint}
                    onChange={(e) => setHint(e.target.value)}
                    placeholder='Ex: "E o numero de sentimentos que sinto por voce"'
                    className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <button
                  onClick={setNumberAction}
                  disabled={!secretNumber || !hint.trim()}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold py-2 rounded-lg transition-colors"
                >
                  Definir Numero
                </button>
              </div>
            )}

            {!isSetter && data.secretNumber > 0 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                <h2 className="text-lg font-bold text-white">Adivinhe o numero!</h2>
                {data.hint && (
                  <div className="bg-white/5 rounded-lg p-3 text-white/80">
                    Dica: &quot;{data.hint}&quot;
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    placeholder="1-10"
                    className="w-24 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white text-center placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyDown={(e) => e.key === "Enter" && guessAction()}
                  />
                  <button
                    onClick={guessAction}
                    disabled={!guess}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-6 py-2 rounded-lg transition-colors"
                  >
                    Chutar
                  </button>
                </div>

                {feedback && (
                  <div
                    className={`text-center p-3 rounded-lg font-bold ${
                      feedback.type === "exact"
                        ? "bg-green-500/20 text-green-300"
                        : feedback.type === "close"
                        ? "bg-yellow-500/20 text-yellow-300"
                        : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}
              </div>
            )}

            {!isSetter && data.secretNumber === 0 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20 text-center">
                <div className="text-4xl mb-4">Aguardando...</div>
                <h2 className="text-lg font-bold text-white">
                  Aguardando o outro jogador definir o numero...
                </h2>
              </div>
            )}

            {gs.status === "finished" && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 text-center space-y-4">
                <div className="text-4xl">Fim!</div>
                <h2 className="text-xl font-bold text-white">Jogo Terminado!</h2>
                <p className="text-white/60">Confira o placar ao lado</p>
                <button
                  onClick={backToLobby}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                >
                  Voltar ao Lobby
                </button>
              </div>
            )}
          </div>

          <div>
            <ScoreBoard
              players={room.players}
              scores={room.scores}
              currentGame="score"
            />
          </div>
        </div>
      </div>
    </main>
  )
}
