"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { Room, MastermindGame } from "@/lib/types"
import ScoreBoard from "@/components/ScoreBoard"

export default function MastermindGameInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roomCode = searchParams.get("room") || ""
  const playerId = searchParams.get("player") || ""
  const [room, setRoom] = useState<Room | null>(null)
  const [codeInput, setCodeInput] = useState<string[]>(["", "", "", ""])
  const [guessInput, setGuessInput] = useState<string[]>(["", "", "", ""])
  const [feedback, setFeedback] = useState<{ cp: number; wp: number } | null>(null)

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
  const data = gs.data as MastermindGame
  const isCreator = room.players[0]?.id === playerId
  const isGuesser = data.guesserId === playerId

  function updateCodeInput(index: number, value: string) {
    if (value.length > 1) return
    const newCode = [...codeInput]
    newCode[index] = value.replace(/[^1-6]/g, "")
    setCodeInput(newCode)
    if (value && index < 3) {
      const next = document.querySelector(`#code-${index + 1}`) as HTMLInputElement
      next?.focus()
    }
  }

  function updateGuessInput(index: number, value: string) {
    if (value.length > 1) return
    const newGuess = [...guessInput]
    newGuess[index] = value.replace(/[^1-6]/g, "")
    setGuessInput(newGuess)
    if (value && index < 3) {
      const next = document.querySelector(`#guess-${index + 1}`) as HTMLInputElement
      next?.focus()
    }
  }

  async function setCodeAction() {
    const code = codeInput.map(Number)
    if (code.some((n) => isNaN(n) || n < 1 || n > 6)) return
    await fetch(`/api/rooms/${roomCode}/mastermind`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_code", code }),
    })
    setCodeInput(["", "", "", ""])
    fetchRoom()
  }

  async function guessAction() {
    const guess = guessInput.map(Number)
    if (guess.some((n) => isNaN(n) || n < 1 || n > 6)) return
    const res = await fetch(`/api/rooms/${roomCode}/mastermind`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "guess", code: guess, playerId }),
    })
    const result = await res.json()
    setFeedback({ cp: result.correctPosition, wp: result.wrongPosition })
    setGuessInput(["", "", "", ""])
    setTimeout(() => {
      setFeedback(null)
      fetchRoom()
    }, 2000)
  }

  async function backToLobby() {
    await fetch(`/api/rooms/${roomCode}`, { method: "PATCH" })
    router.push(`/room/${roomCode}?player=${playerId}`)
  }

  function DigitInput({
    id,
    value,
    onChange,
    disabled,
  }: {
    id: string
    value: string
    onChange: (v: string) => void
    disabled?: boolean
  }) {
    return (
      <input
        id={id}
        type="text"
        inputMode="numeric"
        maxLength={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-14 h-14 text-center text-2xl font-bold bg-white/10 border-2 border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 transition-all"
      />
    )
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
          <h1 className="text-2xl font-bold text-white">Mestre dos Numeros</h1>
          <div className="w-16" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <p className="text-white/60 text-sm mb-1">Como jogar</p>
              <p className="text-white/80 text-sm">
                Use numeros de <strong>1 a 6</strong>. Verde = certo no lugar. Amarelo = certo, mas fora do lugar.
              </p>
            </div>

            {isCreator && data.secretCode.length === 0 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                <h2 className="text-lg font-bold text-white">Defina o codigo secreto</h2>
                <p className="text-sm text-white/60">
                  Escolha 4 numeros de 1 a 6
                </p>
                <div className="flex gap-3 justify-center">
                  {codeInput.map((val, i) => (
                    <DigitInput
                      key={i}
                      id={`code-${i}`}
                      value={val}
                      onChange={(v) => updateCodeInput(i, v)}
                    />
                  ))}
                </div>
                <button
                  onClick={setCodeAction}
                  disabled={codeInput.some((v) => !v)}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold py-2 rounded-lg transition-colors"
                >
                  Definir Codigo
                </button>
              </div>
            )}

            {isCreator && data.secretCode.length > 0 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                <h2 className="text-lg font-bold text-white">
                  Seu codigo:{" "}
                  <span className="text-purple-400 font-mono">
                    {data.secretCode.join(" ")}
                  </span>
                </h2>
                <p className="text-white/60 text-sm">
                  Aguarde o outro jogador descobrir
                </p>
                <div className="space-y-2">
                  {data.history.map((h, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white/5 rounded-lg p-2">
                      <span className="text-white/40 text-sm w-6">#{i + 1}</span>
                      <div className="flex gap-2">
                        {h.guess.map((g, j) => (
                          <span
                            key={j}
                            className="w-8 h-8 flex items-center justify-center bg-white/10 rounded text-white font-bold text-sm"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                      <div className="ml-auto flex gap-1">
                        {Array(h.correctPosition)
                          .fill(0)
                          .map((_, j) => (
                            <span key={`cp-${j}`} className="text-green-400">V</span>
                          ))}
                        {Array(h.wrongPosition)
                          .fill(0)
                          .map((_, j) => (
                            <span key={`wp-${j}`} className="text-yellow-400">A</span>
                          ))}
                        {Array(4 - h.correctPosition - h.wrongPosition)
                          .fill(0)
                          .map((_, j) => (
                            <span key={`np-${j}`} className="text-white/20">X</span>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isGuesser && data.secretCode.length === 0 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20 text-center">
                <div className="text-4xl mb-4">⏳</div>
                <h2 className="text-lg font-bold text-white">
                  Aguardando o código secreto ser definido...
                </h2>
              </div>
            )}

            {isGuesser && data.secretCode.length > 0 && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                <h2 className="text-lg font-bold text-white">Descubra o codigo!</h2>
                <p className="text-white/40 text-sm">
                  Tentativa {data.attempts + 1}/{data.maxAttempts}
                </p>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {data.history.map((h, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white/5 rounded-lg p-2">
                      <span className="text-white/40 text-sm w-6">#{i + 1}</span>
                      <div className="flex gap-2">
                        {h.guess.map((g, j) => (
                          <span
                            key={j}
                            className="w-8 h-8 flex items-center justify-center bg-white/10 rounded text-white font-bold text-sm"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                      <div className="ml-auto flex gap-1">
                        {Array(h.correctPosition)
                          .fill(0)
                          .map((_, j) => (
                            <span key={`cp-${j}`} className="text-green-400">V</span>
                          ))}
                        {Array(h.wrongPosition)
                          .fill(0)
                          .map((_, j) => (
                            <span key={`wp-${j}`} className="text-yellow-400">A</span>
                          ))}
                        {Array(4 - h.correctPosition - h.wrongPosition)
                          .fill(0)
                          .map((_, j) => (
                            <span key={`np-${j}`} className="text-white/20">X</span>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 justify-center">
                  {guessInput.map((val, i) => (
                    <DigitInput
                      key={i}
                      id={`guess-${i}`}
                      value={val}
                      onChange={(v) => updateGuessInput(i, v)}
                    />
                  ))}
                </div>
                <button
                  onClick={guessAction}
                  disabled={guessInput.some((v) => !v)}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2 rounded-lg transition-colors"
                >
                  Chutar
                </button>

                {feedback && (
                  <div className="text-center p-3 rounded-lg bg-white/10 text-white font-bold">
                    {feedback.cp} no lugar | {feedback.wp} fora do lugar
                  </div>
                )}
              </div>
            )}

            {gs.status === "finished" && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 text-center space-y-4">
                <div className="text-4xl">Fim!</div>
                <h2 className="text-xl font-bold text-white">Jogo Terminado!</h2>
                <p className="text-white/60">
                  {data.guessedCorrectly
                    ? `O codigo foi descoberto em ${data.attempts} tentativas!`
                    : `O codigo era: ${data.secretCode.join(" ")}`}
                </p>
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
              currentGame="mastermind"
            />
          </div>
        </div>
      </div>
    </main>
  )
}
