"use client"

import { Suspense } from "react"
import WhoAmIGameInner from "./inner"

export default function WhoAmIGamePage() {
  return (
    <Suspense fallback={<main className="min-h-screen flex items-center justify-center"><div className="text-white/60 text-lg">Carregando...</div></main>}>
      <WhoAmIGameInner />
    </Suspense>
  )
}
