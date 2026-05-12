import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/src/lib/supabase';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('Pedido')
      .select('*, itens:ItemPedido(*, produto:Produto(*))')
      .order('createdAt', { ascending: false });

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar pedidos' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { clienteNome, clienteEmail, items, total } = body;

    if (!clienteNome || !clienteEmail || !items || items.length === 0) {
      return NextResponse.json({ error: 'Dados do pedido incompletos' }, { status: 400 });
    }

    // 1. Criar o pedido
    const { data: pedido, error: pedidoError } = await supabase
      .from('Pedido')
      .insert([{
        clienteNome,
        clienteEmail,
        total: Number(total),
        status: 'Pendente'
      }])
      .select()
      .single();

    if (pedidoError) throw pedidoError;

    // 2. Criar os itens do pedido
    const itemData = items.map((item: any) => ({
      pedidoId: pedido.id,
      produtoId: item.id,
      quantidade: item.quantidade,
      precoUnitario: item.preco
    }));

    const { error: itemsError } = await supabase.from('ItemPedido').insert(itemData);
    if (itemsError) throw itemsError;

    // 3. Atualizar estoque
    for (const item of items) {
      const { data: produto } = await supabase.from('Produto').select('estoque').eq('id', item.id).single();
      if (produto) {
        await supabase
          .from('Produto')
          .update({ estoque: Math.max(0, produto.estoque - item.quantidade) })
          .eq('id', item.id);
      }
    }

    return NextResponse.json(pedido, { status: 201 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: 'Erro ao processar checkout', details: error.message }, { status: 500 });
  }
}
