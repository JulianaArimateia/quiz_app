// app/api/quiz/responder/route.js
import { db } from '../../../../lib/db'
import { NextResponse } from 'next/server'

export async function POST(request) {
  const { participanteId, perguntaId, opcaoId, tempoResposta } = await request.json()

  if (!participanteId || !perguntaId || !opcaoId) {
    return NextResponse.json(
      { erro: 'Dados incompletos' },
      { status: 400 }
    )
  }

  const [opcoes] = await db.query(
    'SELECT correta FROM opcoes WHERE id = ? AND pergunta_id = ?',
    [opcaoId, perguntaId]
  )

  if (opcoes.length === 0) {
    return NextResponse.json(
      { erro: 'Opção não encontrada' },
      { status: 404 }
    )
  }

  const correta = opcoes[0].correta === 1

  let pontos = 0
  if (correta) {
    const tempoMax = 20
    const tempoUsado = Math.min(tempoResposta, tempoMax)
    pontos = Math.round(1000 * (1 - tempoUsado / tempoMax / 2))
  }

  await db.query(
    'INSERT INTO respostas (id, participante_id, pergunta_id, correta, tempo_resposta) VALUES (?, ?, ?, ?, ?)',
    [crypto.randomUUID(), participanteId, perguntaId, correta, tempoResposta]
  )

  if (pontos > 0) {
    await db.query(
      'UPDATE participantes SET pontos = pontos + ? WHERE id = ?',
      [pontos, participanteId]
    )
  }

  return NextResponse.json({ ok: true, correta, pontos })
}