import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "Minigames",
  description: "Jogos para jogar com quem você ama",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-gradient-to-br from-purple-900 via-indigo-900 to-blue-900">
        {children}
      </body>
    </html>
  )
}
