"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { Room, RuleGame } from "@/lib/types"
import ScoreBoard from "@/components/ScoreBoard"

export default function RuleGameInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roomCode = searchParams.get("room") || ""
  const playerId = searchParams.get("player") || ""
  const [room, setRoom] = useState<Room | null>(null)
  const [rule, setRule] = useState("")
  const [character, setCharacter] = useState("")
  const [guess, setGuess] = useState("")
  const [feedback, setFeedback] = useState<string | null>(null)
  const [answered, setAnswered] = useState<boolean | null>(null)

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
  const data = gs.data as RuleGame
  const myName = room.players.find((p) => p.id === playerId)?.name || "Voce"
  const otherPlayer = room.players.find((p) => p.id !== playerId)
  const otherName = otherPlayer?.name || "Oponente"
  const isMyTurn = data.currentTurn === playerId
  const myAskCount = data.askCount[playerId] || 0
  const myMaxAsks = data.maxAsks[playerId] || 0
  const myRemaining = myMaxAsks - myAskCount
  const hasMyRule = !!data.rules[playerId]
  const hasOtherRule = !!data.rules[otherPlayer?.id || ""]
  const bothReady = hasMyRule && hasOtherRule
  const pendingForMe = data.pendingAsk && data.pendingAsk.askerId !== playerId

  async function setRuleAction() {
    if (!rule.trim()) return
    await fetch(`/api/rooms/${roomCode}/rule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_rule", rule: rule.trim(), playerId }),
    })
    setRule("")
    fetchRoom()
  }

  async function askAction() {
    if (!character.trim()) return
    await fetch(`/api/rooms/${roomCode}/rule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ask", character: character.trim(), playerId }),
    })
    setCharacter("")
    fetchRoom()
  }

  async function answerAction(fits: boolean) {
    await fetch(`/api/rooms/${roomCode}/rule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "answer", fits, playerId }),
    })
    fetchRoom()
  }

  async function guessAction() {
    if (!guess.trim()) return
    const res = await fetch(`/api/rooms/${roomCode}/rule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "guess", guess: guess.trim(), playerId }),
    })
    const result = await res.json()
    setAnswered(result.guessCorrect)
    if (result.guessCorrect) {
      const otherRule = data.rules[otherPlayer?.id || ""]
      setFeedback(`Acertou! A regra era: "${otherRule}"`)
    } else {
      setFeedback("Errou! Penalty: -2 pontos e -2 perguntas")
    }
    setGuess("")
    setTimeout(() => {
      setFeedback(null)
      setAnswered(null)
      fetchRoom()
    }, 2500)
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
          <h1 className="text-2xl font-bold text-white">Jogo da Regra</h1>
          <div className="w-16" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            {/* SETUP PHASE */}
            {data.phase === "setup" && !hasMyRule && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                <h2 className="text-lg font-bold text-white">Crie sua regra secreta</h2>
                <p className="text-sm text-white/60">
                  Defina uma regra que {otherName} precisa descobrir
                </p>
                <input
                  type="text"
                  value={rule}
                  onChange={(e) => setRule(e.target.value)}
                  placeholder='Ex: "personagens com poder de fogo"'
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  onClick={setRuleAction}
                  disabled={!rule.trim()}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold py-2 rounded-lg transition-colors"
                >
                  Definir Regra
                </button>
              </div>
            )}

            {data.phase === "setup" && hasMyRule && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20 text-center">
                <div className="text-4xl mb-4">⏳</div>
                <h2 className="text-lg font-bold text-white">
                  {bothReady ? "Iniciando jogo..." : "Aguardando o outro definir a regra..."}
                </h2>
                <p className="text-sm text-white/60 mt-2">
                  Sua regra: <span className="text-purple-400">{data.rules[playerId]}</span>
                </p>
              </div>
            )}

            {/* PLAYING PHASE */}
            {data.phase === "playing" && (
              <>
                {/* Info bar */}
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 flex justify-between items-center">
                  <span className="text-white/60">
                    {isMyTurn ? "Seu turno" : `Turno de ${otherName}`}
                  </span>
                  <span className="text-white font-bold">
                    Perguntas: {myAskCount}/{myMaxAsks} (restam {myRemaining})
                  </span>
                </div>

                {/* History */}
                {data.history.length > 0 && (
                  <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10 space-y-2 max-h-60 overflow-y-auto">
                    <h3 className="text-sm font-semibold text-white/60">Histórico</h3>
                    {data.history.map((h, i) => {
                      const asker = room.players.find((p) => p.id === h.askerId)
                      return (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          <span className="text-white/40">#{i + 1}</span>
                          <span className="text-blue-300">{asker?.name}:</span>
                          <span className="text-white/80">&quot;{h.character}&quot;</span>
                          <span className={h.fits ? "text-green-400" : "text-red-400"}>
                            {h.fits ? "✓ Sim" : "✗ Não"}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Pending question for me to answer */}
                {pendingForMe && data.pendingAsk && (
                  <div className="bg-yellow-500/10 backdrop-blur-sm rounded-xl p-6 border border-yellow-500/30 space-y-4">
                    <h2 className="text-lg font-bold text-yellow-300">
                      {otherName} perguntou:
                    </h2>
                    <p className="text-xl text-white font-bold">
                      &quot;{data.pendingAsk.character}&quot; se encaixa na sua regra?
                    </p>
                    <p className="text-sm text-white/60">
                      Sua regra: <span className="text-purple-400">{data.rules[playerId]}</span>
                    </p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => answerAction(true)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg transition-colors text-lg"
                      >
                        Sim ✓
                      </button>
                      <button
                        onClick={() => answerAction(false)}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg transition-colors text-lg"
                      >
                        Não ✗
                      </button>
                    </div>
                  </div>
                )}

                {/* My turn: ask or guess */}
                {isMyTurn && !data.pendingAsk && (
                  <div className="space-y-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 space-y-4">
                      <h2 className="text-lg font-bold text-white">Teste um personagem</h2>
                      <p className="text-sm text-white/60">
                        Pergunte se um personagem se encaixa na regra de {otherName}
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={character}
                          onChange={(e) => setCharacter(e.target.value)}
                          placeholder='Ex: "Goku", "Naruto"...'
                          className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onKeyDown={(e) => e.key === "Enter" && askAction()}
                        />
                        <button
                          onClick={askAction}
                          disabled={!character.trim()}
                          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-6 py-2 rounded-lg transition-colors"
                        >
                          Perguntar
                        </button>
                      </div>
                    </div>

                    <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-3">
                      <p className="text-sm text-white/60 text-center">ou chute a regra de {otherName}:</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={guess}
                          onChange={(e) => setGuess(e.target.value)}
                          placeholder="Sua resposta..."
                          className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-500"
                          onKeyDown={(e) => e.key === "Enter" && guessAction()}
                        />
                        <button
                          onClick={guessAction}
                          disabled={!guess.trim()}
                          className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold px-6 py-2 rounded-lg transition-colors"
                        >
                          Chutar
                        </button>
                      </div>
                      <p className="text-xs text-yellow-400/60 text-center">
                        ⚠ Chutar e errar: -2 pontos e -2 perguntas
                      </p>
                    </div>
                  </div>
                )}

                {/* Waiting, no pending ask */}
                {!isMyTurn && !pendingForMe && (
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-8 border border-white/20 text-center">
                    <div className="text-4xl mb-4">⏳</div>
                    <h2 className="text-lg font-bold text-white">
                      Aguardando {otherName}...
                    </h2>
                  </div>
                )}
              </>
            )}

            {/* FINISHED */}
            {data.phase === "finished" && (
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 text-center space-y-4">
                <div className="text-4xl">🎯</div>
                <h2 className="text-xl font-bold text-white">Jogo Terminado!</h2>
                {gs.winner === playerId && (
                  <p className="text-green-400 font-bold">Voce venceu!</p>
                )}
                {gs.winner && gs.winner !== playerId && (
                  <p className="text-red-400">{otherName} venceu!</p>
                )}
                {!gs.winner && (
                  <p className="text-white/60">Empate!</p>
                )}
                <div className="space-y-1 text-sm">
                  <p className="text-white/60">
                    Sua regra: <span className="text-purple-400">{data.rules[playerId]}</span>
                  </p>
                  <p className="text-white/60">
                    Regra de {otherName}: <span className="text-purple-400">{data.rules[otherPlayer?.id || ""]}</span>
                  </p>
                </div>
                {feedback && (
                  <div
                    className={`p-3 rounded-lg font-bold ${
                      answered
                        ? "bg-green-500/20 text-green-300"
                        : "bg-red-500/20 text-red-300"
                    }`}
                  >
                    {feedback}
                  </div>
                )}
                <button
                  onClick={backToLobby}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                >
                  Voltar ao Lobby
                </button>
              </div>
            )}

            {/* Feedback toast */}
            {data.phase !== "finished" && feedback && (
              <div
                className={`text-center p-3 rounded-lg font-bold ${
                  answered
                    ? "bg-green-500/20 text-green-300"
                    : "bg-red-500/20 text-red-300"
                }`}
              >
                {feedback}
              </div>
            )}
          </div>

          <div>
            <ScoreBoard
              players={room.players}
              scores={room.scores}
              currentGame="rule"
            />
          </div>
        </div>
      </div>
    </main>
  )
}
