// app/api/test-db/route.js
import { db } from '../../../lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Testa conexão
    const [result] = await db.query('SELECT 1 as test');
    console.log('DB Connection:', result);
    
    // Lista todas as tabelas
    const [tables] = await db.query('SHOW TABLES');
    console.log('Tables:', tables);
    
    // Conta participantes
    const [count] = await db.query('SELECT COUNT(*) as total FROM participantes');
    console.log('Total participantes:', count);
    
    // Lista últimos 5 participantes
    const [recent] = await db.query('SELECT * FROM participantes ORDER BY id DESC LIMIT 5');
    console.log('Recent participants:', recent);
    
    return NextResponse.json({
      ok: true,
      tables,
      totalParticipantes: count[0]?.total || 0,
      recent
    });
  } catch (error) {
    console.error('DB Error:', error);
    return NextResponse.json({ 
      ok: false, 
      error: error.message 
    }, { status: 500 });
  }
}