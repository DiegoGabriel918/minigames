import { NextResponse } from "next/server"
import { getRoom, updateRoom } from "@/lib/store"
import type {
  GameState,
  RuleGame,
  ScoreGame,
  WhoAmIGame,
  MastermindGame,
  ConnectionGame,
} from "@/lib/types"

function initRuleGame(players: [any, any]): GameState {
  return {
    type: "rule",
    currentTurn: players[0].id,
    players,
    scores: {},
    status: "playing",
    data: {
      type: "rule",
      rules: {},
      phase: "setup",
      currentTurn: players[0].id,
      history: [],
      pendingAsk: null,
      askCount: { [players[0].id]: 0, [players[1].id]: 0 },
      maxAsks: { [players[0].id]: 5, [players[1].id]: 5 },
    },
  }
}

function initScoreGame(players: [any, any]): GameState {
  return {
    type: "score",
    currentTurn: players[0].id,
    players,
    scores: {},
    status: "playing",
    data: {
      type: "score",
      secretNumber: 0,
      hint: "",
      round: 1,
      totalRounds: 5,
      guesserId: players[1].id,
    },
  }
}

function initWhoAmIGame(players: [any, any]): GameState {
  return {
    type: "whoami",
    currentTurn: players[0].id,
    players,
    scores: {},
    status: "playing",
    data: {
      type: "whoami",
      secrets: {},
      phase: "setup",
      currentTurn: players[0].id,
      history: [],
      pendingQuestion: null,
      askCount: { [players[0].id]: 0, [players[1].id]: 0 },
      maxQuestions: { [players[0].id]: 10, [players[1].id]: 10 },
    },
  }
}

function initMastermindGame(players: [any, any]): GameState {
  return {
    type: "mastermind",
    currentTurn: players[0].id,
    players,
    scores: {},
    status: "playing",
    data: {
      type: "mastermind",
      secretCode: [],
      guesserId: players[1].id,
      attempts: 0,
      maxAttempts: 10,
      history: [],
      guessedCorrectly: false,
    },
  }
}

function initConnectionGame(players: [any, any]): GameState {
  return {
    type: "connection",
    currentTurn: "",
    players,
    scores: {},
    status: "playing",
    data: {
      type: "connection",
      phase: "playing",
      rounds: [],
      currentRound: 0,
      maxRounds: 10,
      submissions: {},
      matched: false,
    },
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string; game: string }> }
) {
  const { code, game } = await params
  const room = getRoom(code)
  if (!room) {
    return NextResponse.json({ error: "Sala não encontrada" }, { status: 404 })
  }

  const body = await request.json()
  const { action, playerId } = body

  if (action === "start") {
    const players = room.players as [any, any]
    if (players.length < 2) {
      return NextResponse.json({ error: "Precisa de 2 jogadores" }, { status: 400 })
    }

    let gameState: GameState
    switch (game) {
      case "rule":
        gameState = initRuleGame(players)
        break
      case "score":
        gameState = initScoreGame(players)
        break
      case "whoami":
        gameState = initWhoAmIGame(players)
        break
      case "mastermind":
        gameState = initMastermindGame(players)
        break
      case "connection":
        gameState = initConnectionGame(players)
        break
      default:
        return NextResponse.json({ error: "Jogo inválido" }, { status: 400 })
    }

    room.currentGame = game as any
    room.gameState = gameState
    return NextResponse.json(room)
  }

  if (!room.gameState) {
    return NextResponse.json({ error: "Nenhum jogo em andamento" }, { status: 400 })
  }

  const gs = room.gameState

  // ──────────── RULE GAME ────────────
  if (game === "rule" && gs.type === "rule") {
    const data = gs.data as RuleGame

    if (action === "set_rule") {
      data.rules[playerId] = body.rule
      if (Object.keys(data.rules).length >= 2) {
        data.phase = "playing"
        data.currentTurn = gs.players[0].id
      }
      return NextResponse.json(room)
    }

    if (action === "ask") {
      if (data.phase !== "playing") {
        return NextResponse.json({ error: "Jogo ainda não começou" }, { status: 400 })
      }
      if (playerId !== data.currentTurn) {
        return NextResponse.json({ error: "Não é sua vez" }, { status: 400 })
      }
      if (data.pendingAsk) {
        return NextResponse.json({ error: "Já existe uma pergunta pendente" }, { status: 400 })
      }
      if ((data.askCount[playerId] || 0) >= (data.maxAsks[playerId] || 0)) {
        return NextResponse.json({ error: "Você esgotou suas perguntas" }, { status: 400 })
      }
      data.pendingAsk = { askerId: playerId, character: body.character }
      data.askCount[playerId] = (data.askCount[playerId] || 0) + 1
      return NextResponse.json(room)
    }

    if (action === "answer") {
      if (!data.pendingAsk) {
        return NextResponse.json({ error: "Nenhuma pergunta pendente" }, { status: 400 })
      }
      if (playerId === data.pendingAsk.askerId) {
        return NextResponse.json({ error: "Não pode responder sua própria pergunta" }, { status: 400 })
      }
      data.history.push({
        askerId: data.pendingAsk.askerId,
        character: data.pendingAsk.character,
        fits: body.fits,
      })
      data.pendingAsk = null
      data.currentTurn = data.currentTurn === gs.players[0].id ? gs.players[1].id : gs.players[0].id
      return NextResponse.json(room)
    }

    if (action === "guess") {
      const otherPlayer = gs.players.find((p) => p.id !== playerId)
      if (!otherPlayer) {
        return NextResponse.json({ error: "Jogador não encontrado" }, { status: 400 })
      }
      const otherRule = data.rules[otherPlayer.id] || ""
      const isCorrect = body.guess.toLowerCase().trim() === otherRule.toLowerCase().trim()

      if (isCorrect) {
        const points = Math.max(2, 10 - (data.askCount[playerId] || 0) * 2)
        room.scores[playerId] = (room.scores[playerId] || 0) + points
        data.phase = "finished"
        gs.status = "finished"
        gs.winner = playerId
      } else {
        room.scores[playerId] = (room.scores[playerId] || 0) - 2
        data.maxAsks[playerId] = Math.max((data.askCount[playerId] || 0) + 1, (data.maxAsks[playerId] || 5) - 2)
        data.pendingAsk = null
        data.currentTurn = data.currentTurn === gs.players[0].id ? gs.players[1].id : gs.players[0].id

        const p0Done = (data.askCount[gs.players[0].id] || 0) >= (data.maxAsks[gs.players[0].id] || 0)
        const p1Done = (data.askCount[gs.players[1].id] || 0) >= (data.maxAsks[gs.players[1].id] || 0)
        if (p0Done && p1Done) {
          data.phase = "finished"
          gs.status = "finished"
          const s0 = room.scores[gs.players[0].id] || 0
          const s1 = room.scores[gs.players[1].id] || 0
          gs.winner = s0 !== s1 ? (s0 > s1 ? gs.players[0].id : gs.players[1].id) : undefined
        }
      }

      return NextResponse.json({ room, guessCorrect: isCorrect })
    }
  }

  // ──────────── SCORE GAME ────────────
  if (game === "score" && gs.type === "score") {
    const data = gs.data as ScoreGame

    if (action === "set_number") {
      data.secretNumber = body.number
      data.hint = body.hint
      return NextResponse.json(room)
    }

    if (action === "guess") {
      if (playerId !== data.guesserId) {
        return NextResponse.json({ error: "Não é sua vez" }, { status: 400 })
      }
      const guess = body.number as number
      let result: "exact" | "close" | "wrong"
      let points = 0

      if (guess === data.secretNumber) {
        result = "exact"
        points = 3
      } else if (Math.abs(guess - data.secretNumber) === 1) {
        result = "close"
        points = 1
      } else {
        result = "wrong"
      }

      data.lastGuess = { playerId, number: guess, result }
      room.scores[playerId] = (room.scores[playerId] || 0) + points

      if (data.round >= data.totalRounds) {
        gs.status = "finished"
        const entries = Object.entries(room.scores)
        if (entries.length >= 2) {
          gs.winner = entries.sort((a, b) => b[1] - a[1])[0][0]
        }
      } else {
        data.round++
        data.guesserId = data.guesserId === gs.players[0].id ? gs.players[1].id : gs.players[0].id
      }

      return NextResponse.json({ room, guessResult: result, points })
    }
  }

  // ──────────── WHO AM I GAME ────────────
  if (game === "whoami" && gs.type === "whoami") {
    const data = gs.data as WhoAmIGame

    if (action === "set_answer") {
      data.secrets[playerId] = body.answer
      if (Object.keys(data.secrets).length >= 2) {
        data.phase = "playing"
        data.currentTurn = gs.players[0].id
      }
      return NextResponse.json(room)
    }

    if (action === "ask") {
      if (data.phase !== "playing") {
        return NextResponse.json({ error: "Jogo ainda não começou" }, { status: 400 })
      }
      if (playerId !== data.currentTurn) {
        return NextResponse.json({ error: "Não é sua vez" }, { status: 400 })
      }
      if (data.pendingQuestion) {
        return NextResponse.json({ error: "Já existe uma pergunta pendente" }, { status: 400 })
      }
      if ((data.askCount[playerId] || 0) >= (data.maxQuestions[playerId] || 0)) {
        return NextResponse.json({ error: "Você esgotou suas perguntas" }, { status: 400 })
      }
      data.pendingQuestion = { askerId: playerId, question: body.question }
      data.askCount[playerId] = (data.askCount[playerId] || 0) + 1
      return NextResponse.json(room)
    }

    if (action === "answer") {
      if (!data.pendingQuestion) {
        return NextResponse.json({ error: "Nenhuma pergunta pendente" }, { status: 400 })
      }
      if (playerId === data.pendingQuestion.askerId) {
        return NextResponse.json({ error: "Não pode responder sua própria pergunta" }, { status: 400 })
      }
      data.history.push({
        askerId: data.pendingQuestion.askerId,
        question: data.pendingQuestion.question,
        answer: body.answer,
      })
      data.pendingQuestion = null
      data.currentTurn = data.currentTurn === gs.players[0].id ? gs.players[1].id : gs.players[0].id
      return NextResponse.json(room)
    }

    if (action === "guess") {
      const otherPlayer = gs.players.find((p) => p.id !== playerId)
      if (!otherPlayer) {
        return NextResponse.json({ error: "Jogador não encontrado" }, { status: 400 })
      }
      const otherSecret = data.secrets[otherPlayer.id] || ""
      const isCorrect = body.guess.toLowerCase().trim() === otherSecret.toLowerCase().trim()

      if (isCorrect) {
        const points = Math.max(2, 10 - (data.askCount[playerId] || 0) * 2)
        room.scores[playerId] = (room.scores[playerId] || 0) + points
        data.phase = "finished"
        gs.status = "finished"
        gs.winner = playerId
      } else {
        room.scores[playerId] = (room.scores[playerId] || 0) - 2
        data.maxQuestions[playerId] = Math.max((data.askCount[playerId] || 0) + 1, (data.maxQuestions[playerId] || 10) - 2)
        data.pendingQuestion = null
        data.currentTurn = data.currentTurn === gs.players[0].id ? gs.players[1].id : gs.players[0].id

        const p0Done = (data.askCount[gs.players[0].id] || 0) >= (data.maxQuestions[gs.players[0].id] || 0)
        const p1Done = (data.askCount[gs.players[1].id] || 0) >= (data.maxQuestions[gs.players[1].id] || 0)
        if (p0Done && p1Done) {
          data.phase = "finished"
          gs.status = "finished"
          const s0 = room.scores[gs.players[0].id] || 0
          const s1 = room.scores[gs.players[1].id] || 0
          gs.winner = s0 !== s1 ? (s0 > s1 ? gs.players[0].id : gs.players[1].id) : undefined
        }
      }

      return NextResponse.json({ room, guessCorrect: isCorrect })
    }
  }

  // ──────────── MASTERMIND GAME ────────────
  if (game === "mastermind" && gs.type === "mastermind") {
    const data = gs.data as MastermindGame

    if (action === "set_code") {
      data.secretCode = body.code
      return NextResponse.json(room)
    }

    if (action === "guess") {
      if (playerId !== data.guesserId) {
        return NextResponse.json({ error: "Não é sua vez" }, { status: 400 })
      }
      if (data.secretCode.length === 0) {
        return NextResponse.json({ error: "O código ainda não foi definido" }, { status: 400 })
      }
      const guess = body.code as number[]
      let correctPosition = 0
      let wrongPosition = 0

      const secretCopy = [...data.secretCode]
      const guessCopy = [...guess]

      for (let i = 0; i < 4; i++) {
        if (guessCopy[i] === secretCopy[i]) {
          correctPosition++
          secretCopy[i] = -1
          guessCopy[i] = -2
        }
      }

      for (let i = 0; i < 4; i++) {
        if (guessCopy[i] === -2) continue
        const idx = secretCopy.indexOf(guessCopy[i])
        if (idx !== -1) {
          wrongPosition++
          secretCopy[idx] = -1
        }
      }

      data.attempts++
      data.history.push({ guess, correctPosition, wrongPosition })

      if (correctPosition === 4) {
        data.guessedCorrectly = true
        gs.status = "finished"
        const points = Math.max(1, 10 - data.attempts)
        room.scores[data.guesserId] = (room.scores[data.guesserId] || 0) + points
        gs.winner = data.guesserId
      } else if (data.attempts >= data.maxAttempts) {
        gs.status = "finished"
      }

      return NextResponse.json({ room, correctPosition, wrongPosition })
    }
  }

  // ──────────── CONNECTION GAME ────────────
  if (game === "connection" && gs.type === "connection") {
    const data = gs.data as ConnectionGame

    if (action === "submit_word") {
      if (data.phase === "finished") {
        return NextResponse.json({ error: "Jogo já terminou" }, { status: 400 })
      }
      if (data.submissions[playerId]) {
        return NextResponse.json({ error: "Você já enviou uma palavra nesta rodada" }, { status: 400 })
      }

      data.submissions[playerId] = body.word

      if (Object.keys(data.submissions).length >= 2) {
        const p0Word = data.submissions[gs.players[0].id] || ""
        const p1Word = data.submissions[gs.players[1].id] || ""
        data.rounds.push({ player0Word: p0Word, player1Word: p1Word })
        data.submissions = {}
        data.currentRound++

        if (p0Word.toLowerCase().trim() === p1Word.toLowerCase().trim()) {
          data.matched = true
          data.phase = "finished"
          gs.status = "finished"
          const points = Math.max(1, 10 - data.rounds.length)
          room.scores[gs.players[0].id] = (room.scores[gs.players[0].id] || 0) + points
          room.scores[gs.players[1].id] = (room.scores[gs.players[1].id] || 0) + points
          gs.winner = "both"
        } else if (data.currentRound >= data.maxRounds) {
          data.phase = "finished"
          gs.status = "finished"
        }
      }

      return NextResponse.json(room)
    }
  }

  return NextResponse.json({ error: "Ação inválida" }, { status: 400 })
}
