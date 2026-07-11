export type Player = {
  id: string
  name: string
}

export type GameType = "rule" | "score" | "whoami" | "mastermind" | "connection"

export type GameState = {
  type: GameType
  currentTurn: string
  players: [Player, Player]
  scores: Record<string, number>
  data: RuleGame | ScoreGame | WhoAmIGame | MastermindGame | ConnectionGame
  status: "waiting" | "playing" | "finished"
  winner?: string
}

export type RuleGame = {
  type: "rule"
  rules: Record<string, string>
  phase: "setup" | "playing" | "finished"
  currentTurn: string
  history: { askerId: string; character: string; fits: boolean }[]
  pendingAsk: { askerId: string; character: string } | null
  askCount: Record<string, number>
  maxAsks: Record<string, number>
}

export type ScoreGame = {
  type: "score"
  secretNumber: number
  hint: string
  round: number
  totalRounds: number
  lastGuess?: { playerId: string; number: number; result: "exact" | "close" | "wrong" }
  guesserId: string
}

export type WhoAmIGame = {
  type: "whoami"
  secrets: Record<string, string>
  phase: "setup" | "playing" | "finished"
  currentTurn: string
  history: { askerId: string; question: string; answer: "sim" | "nao" }[]
  pendingQuestion: { askerId: string; question: string } | null
  askCount: Record<string, number>
  maxQuestions: Record<string, number>
}

export type MastermindGame = {
  type: "mastermind"
  secretCode: number[]
  guesserId: string
  attempts: number
  maxAttempts: number
  history: { guess: number[]; correctPosition: number; wrongPosition: number }[]
  guessedCorrectly: boolean
}

export type ConnectionGame = {
  type: "connection"
  phase: "playing" | "finished"
  rounds: { player0Word: string; player1Word: string }[]
  currentRound: number
  maxRounds: number
  submissions: Record<string, string>
  matched: boolean
}

export type Room = {
  code: string
  players: Player[]
  scores: Record<string, number>
  currentGame: GameType | null
  gameState: GameState | null
  createdAt: number
}
