import { db } from '../../../../../lib/db'
import { NextResponse } from 'next/server'

// GET: O celular usa isso para saber se o jogo começou
export async function GET(request, { params }) {
  const { id } = await params

  try {
    // Buscamos as colunas individuais que realmente importam
    const [rows] = await db.query(
      'SELECT rodando, indice, inicio, finalizado FROM quizzes WHERE id = ?',
      [id]
    )

    if (rows.length === 0) {
      return NextResponse.json({ erro: 'Quiz não encontrado' }, { status: 404 })
    }

    const row = rows[0];

    // Montamos o objeto "estado" para o celular não quebrar
    const estado = {
      rodando: row.rodando === 1,
      indice: row.indice || 0,
      inicio: row.inicio || 0,
      finalizado: row.finalizado === 1
    }

    return NextResponse.json({ ok: true, estado })
  } catch (error) {
    console.error("ERRO NO GET CONTROLE:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: O Telão usa isso para iniciar/parar o jogo
export async function POST(request, { params }) {
  const { id } = await params;
  
  try {
    const body = await request.json();
    console.log("Recebido para controle:", body);

    // Salvamos nas colunas individuais
    await db.query(
      `UPDATE quizzes SET 
        rodando = ?, 
        indice = ?, 
        inicio = ?, 
        finalizado = ? 
      WHERE id = ?`,
      [
        body.rodando ? 1 : 0,
        body.indice || 0,
        body.inicio || 0,
        body.finalizado ? 1 : 0,
        id
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("ERRO NA ROTA DE CONTROLE:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}