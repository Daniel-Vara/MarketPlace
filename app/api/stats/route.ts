import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/src/lib/supabase';

export async function GET() {
  try {
    const [ordersRes, productsRes, categoriesRes] = await Promise.all([
      supabase.from('Pedido').select('total, createdAt'),
      supabase.from('Produto').select('id', { count: 'exact' }),
      supabase.from('Categoria').select('id', { count: 'exact' })
    ]);

    if (ordersRes.error) throw ordersRes.error;
    if (productsRes.error) throw productsRes.error;
    if (categoriesRes.error) throw categoriesRes.error;

    const totalRevenue = ordersRes.data.reduce((sum, order) => sum + order.total, 0);
    const totalOrders = ordersRes.data.length;
    const totalProducts = productsRes.count || 0;
    const totalCategories = categoriesRes.count || 0;

    // Métricas por dia (últimos 7 dias)
    const dailyStats: any = {};
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      dailyStats[dateStr] = 0;
    }

    ordersRes.data.forEach(order => {
      const dateStr = new Date(order.createdAt).toISOString().split('T')[0];
      if (dailyStats[dateStr] !== undefined) {
        dailyStats[dateStr] += order.total;
      }
    });

    const chartData = Object.entries(dailyStats).map(([date, value]) => ({
      date,
      revenue: value
    }));

    return NextResponse.json({
      totalRevenue,
      totalOrders,
      totalProducts,
      totalCategories,
      chartData
    });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar estatísticas' }, { status: 500 });
  }
}
