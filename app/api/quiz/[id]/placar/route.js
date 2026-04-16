// app/api/quiz/[id]/placar/route.js
import { db } from '../../../../../lib/db'
import { NextResponse } from 'next/server'



export async function GET(request, { params }) {
  const { id } = await params

  try {
    // Busca o placar somando os pontos de cada participante
   const [placar] = await db.query(
      `SELECT id, nome, pontos
       FROM participantes
       WHERE quiz_id = ?
       ORDER BY pontos DESC`,
      [id]
    )

    // IMPORTANTE: Sempre retorne um objeto, mesmo que o placar esteja vazio
    return NextResponse.json({ placar: placar || [] })

  } catch (error) {
    console.error('Erro ao buscar placar:', error)
    // Retorna um JSON de erro em vez de deixar a requisição "pendurada"
    return NextResponse.json({ placar: [], erro: "Falha ao buscar dados" }, { status: 500 })
  }

  // export async function GET(request, { params }) {
  //   const { id } = await params

  //  const [placar] = await db.query(
  //    `SELECT id, nome, pontos
  //     FROM participantes
  //     WHERE quiz_id = ?
  //     ORDER BY pontos DESC`,
  //    [id]
  //  )

  // return NextResponse.json({ ok: true, placar })

  // Exemplo do que deve estar no seu GET de placar
  // const [placar] = await db.query(`
  //   SELECT pa.nome, SUM(re.pontos) as pontos
  //   FROM participantes pa
  //   LEFT JOIN respostas re ON re.participante_id = pa.id
  //   WHERE pa.quiz_id = ?
  //   GROUP BY pa.id
  //   ORDER BY pontos DESC
  // `, [id]);
}