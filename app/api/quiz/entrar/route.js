// app/api/quiz/entrar/route.js
import { db } from '../../../../lib/db'
import { NextResponse } from 'next/server'

export async function POST(request) {
  const { pin, nome } = await request.json()

  if (!pin || !nome) {
    return NextResponse.json(
      { erro: 'PIN e nome são obrigatórios' },
      { status: 400 }
    )
  }

  const [quizzes] = await db.query(
    'SELECT * FROM quizzes WHERE pin = ?',
    [pin]
  )

  if (quizzes.length === 0) {
    return NextResponse.json(
      { erro: 'Quiz não encontrado' },
      { status: 404 }
    )
  }

  const quiz = quizzes[0]

  const participanteId = crypto.randomUUID()
  await db.query(
    'INSERT INTO participantes (id, quiz_id, nome) VALUES (?, ?, ?)',
    [participanteId, quiz.id, nome]
  )

  return NextResponse.json({
    ok: true,
    participanteId,
    quizId: quiz.id,
    quizNome: quiz.nome
  })
}