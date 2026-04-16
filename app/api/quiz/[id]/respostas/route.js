// app/api/quiz/[id]/respostas/route.js
import { db } from '../../../../../lib/db'
import { NextResponse } from 'next/server'

export async function GET(request, { params }) {
  const { id } = await params

  const [total] = await db.query(
    `SELECT COUNT(id) as total
     FROM participantes WHERE quiz_id = ?`,
    [id]
  )

  const [porPergunta] = await db.query(
    `SELECT r.pergunta_id, p.texto, p.ordem,
            COUNT(r.id) as responderam,
            SUM(r.correta) as corretas
     FROM respostas r
     JOIN perguntas p ON p.id = r.pergunta_id
     WHERE p.quiz_id = ?
     GROUP BY r.pergunta_id
     ORDER BY p.ordem`,
    [id]
  )

  return NextResponse.json({
    ok: true,
    totalParticipantes: total[0].total,
    porPergunta
  })
}