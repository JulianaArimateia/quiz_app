// app/api/quiz/[id]/participantes/route.js
import { db } from '../../../../../lib/db'
import { NextResponse } from 'next/server'

export async function GET(request, { params }) {
  const { id } = await params

  const [participantes] = await db.query(
    `SELECT p.id, p.nome, p.pontos,
            COUNT(r.id) as respostas
     FROM participantes p
     LEFT JOIN respostas r ON r.participante_id = p.id
     WHERE p.quiz_id = ?
     GROUP BY p.id
     ORDER BY p.pontos DESC`,
    [id]
  )

  return NextResponse.json({ ok: true, participantes })
}

export async function DELETE(request, { params }) {
  const { id } = await params
  const { participanteId } = await request.json()

  await db.query('DELETE FROM respostas WHERE participante_id = ?', [participanteId])
  await db.query('DELETE FROM participantes WHERE id = ? AND quiz_id = ?', [participanteId, id])

  return NextResponse.json({ ok: true })
}