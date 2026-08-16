'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import api from '../../../utils/api';
import { formatPrice } from '../../../utils/format';
import { 
  Loader2,
  AlertCircle,
  Search,
  Database,
  Briefcase,
  Layers,
  MoreVertical,
  Sliders
} from 'lucide-react';
import EvrlyLoader from '../../../components/common/EvrlyLoader';

export default function SellerDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sales Overtime filter state
  const [chartView, setChartView] = useState('both'); // 'both', 'revenue', 'orders'
  const [showChartFilter, setShowChartFilter] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/seller/login');
      return;
    }

    if (session && session.user.role !== 'seller') {
      router.push('/');
      return;
    }

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const statsRes = await api.get('/seller/dashboard');
        setStats(statsRes.data);

        // Fetch products and orders only if shop/seller is approved
        if (statsRes.data.isApproved) {
          try {
            const [productsRes, ordersRes] = await Promise.all([
              api.get('/seller/products'),
              api.get('/seller/orders'),
            ]);
            setProducts(productsRes.data || []);
            setOrders(ordersRes.data || []);
          } catch (err) {
            console.error('Error fetching seller products/orders:', err);
          }
        }
      } catch (error) {
        console.error('Error fetching seller stats:', error);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      fetchDashboardData();
    }
  }, [session, status]);

  // ── Calculated Earnings & Metrics ──
  const statsCalc = React.useMemo(() => {
    const totalSales = orders.reduce((sum, order) => {
      if (order.paymentStatus === 'paid') {
        const orderTotal = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        return sum + orderTotal;
      }
      return sum;
    }, 0);

    const totalOrders = orders.length;
    const avgOrderValue = totalOrders > 0 ? (totalSales / totalOrders) : 0;

    return {
      totalSales,
      totalOrders,
      avgOrderValue
    };
  }, [orders]);

  // ── Last 8 Months Sales Overtime data ──
  const monthlyData = React.useMemo(() => {
    const months = [];
    const today = new Date();
    
    // Generate X-axis month buckets (Jun, Jul, Aug, Sep, Oct, Nov, Dec, Jan style)
    for (let i = 7; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      months.push({
        name: d.toLocaleDateString('en-US', { month: 'short' }),
        monthNum: d.getMonth(),
        year: d.getFullYear(),
        revenue: 0,
        ordersCount: 0
      });
    }

    orders.forEach(order => {
      if (order.paymentStatus === 'paid' && order.createdAt) {
        const oDate = new Date(order.createdAt);
        const oMonth = oDate.getMonth();
        const oYear = oDate.getFullYear();
        
        const match = months.find(m => m.monthNum === oMonth && m.year === oYear);
        if (match) {
          const orderTotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
          match.revenue += orderTotal;
          match.ordersCount += order.items.reduce((sum, item) => sum + item.quantity, 0);
        }
      }
    });

    return months;
  }, [orders]);

  // ── SVG Curve details for Sales Overtime Chart ──
  const chartParams = React.useMemo(() => {
    const maxRevenue = Math.max(...monthlyData.map(d => d.revenue), 1000);
    const maxOrders = Math.max(...monthlyData.map(d => d.ordersCount), 10);
    const xCoords = [40, 115, 190, 265, 340, 415, 490, 565];

    const getRevenueY = (val) => 130 - (val / maxRevenue) * 90;
    const getOrdersY = (val) => 140 - (val / maxOrders) * 60;

    const revenuePoints = monthlyData.map((d, i) => `${xCoords[i]},${getRevenueY(d.revenue)}`);
    const ordersPoints = monthlyData.map((d, i) => `${xCoords[i]},${getOrdersY(d.ordersCount)}`);

    return {
      revenuePath: `M ${revenuePoints.join(' L ')}`,
      ordersPath: `M ${ordersPoints.join(' L ')}`,
      xCoords,
      getRevenueY,
      getOrdersY,
      maxRevenue,
      maxOrders
    };
  }, [monthlyData]);

  // ── Top Selling Products Calculation ──
  const topSellingProducts = React.useMemo(() => {
    if (!orders || orders.length === 0 || !products || products.length === 0) {
      return [];
    }

    const productSalesMap = {};

    orders.forEach(order => {
      if (order.paymentStatus === 'paid') {
        order.items.forEach(item => {
          const prodId = item.product;
          if (!productSalesMap[prodId]) {
            productSalesMap[prodId] = 0;
          }
          productSalesMap[prodId] += item.quantity;
        });
      }
    });

    const aggregated = products.map(prod => {
      const salesCount = productSalesMap[prod._id] || 0;
      return {
        _id: prod._id,
        name: prod.name,
        image: prod.images?.[0],
        salesCount,
        stock: prod.stock
      };
    });

    return aggregated
      .sort((a, b) => b.salesCount - a.salesCount)
      .slice(0, 3);
  }, [orders, products]);

  // ── Latest Orders formatting ──
  const latestOrders = React.useMemo(() => {
    return orders.slice(0, 3).map(order => {
      const mainItem = order.items[0];
      const totalPrice = order.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
      return {
        _id: order._id,
        shortId: `#${order._id.substring(18).toUpperCase()}`,
        productName: mainItem?.name || 'Gifting Product',
        dateStr: new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) + ', ' + new Date(order.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
        price: totalPrice,
        paymentMethod: order.paymentStatus === 'paid' ? 'Credit Card' : 'Transfer',
        status: mainItem?.orderStatus === 'delivered' ? 'Completed' : 'Processing'
      };
    });
  }, [orders]);

  // ── Export Orders handler ──
  const handleExportOrders = () => {
    if (orders.length === 0) {
      alert('No orders available to export.');
      return;
    }
    const headers = ['Order ID', 'Product', 'Date', 'Price', 'Payment Status', 'Fulfillment Status'];
    const rows = orders.map(o => [
      `#${o._id.substring(18).toUpperCase()}`,
      o.items.map(i => i.name).join('; '),
      new Date(o.createdAt).toLocaleString(),
      o.items.reduce((sum, i) => sum + (i.price * i.quantity), 0),
      o.paymentStatus,
      o.status || 'Processing'
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `orders_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (status === 'loading' || loading) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-white">
        <EvrlyLoader />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="w-full min-h-screen flex justify-center items-center bg-[#f8f9fa]">
        <div className="max-w-md mx-auto text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h2 className="text-xl font-bold">Failed to load Seller profile</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-white p-8 space-y-6 text-left">
      
      {/* ── Top Header Row (Novanest style - borderless search, profile removed) ── */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        
        {/* Search input with lens icon on right corner instead of microphone (Width: 420px, Radius: 8px) */}
        <div className="relative w-full sm:w-[420px] bg-white border border-gray-200/80 rounded-[8px] flex items-center">
          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-4 pr-10 py-2.5 text-xs focus:outline-none transition-all rounded-[8px] text-gray-700 bg-white"
          />
          {/* Magnifying glass lens icon on the right side exactly as requested */}
          <Search className="absolute right-3 h-4 w-4 text-gray-400 cursor-pointer hover:text-pink-650" />
        </div>

      </div>

      {/* Moderation approval alert if not verified */}
      {!stats.isApproved && (
        <div className="p-4 bg-amber-50/60 border border-amber-100 text-amber-800 rounded-[12px] flex gap-3 items-start shadow-xs">
          <AlertCircle className="h-4.5 w-4.5 text-amber-500 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5 text-xs">
            <h4 className="font-bold text-amber-850">Shop Verification Pending Approval</h4>
            <p className="text-[10px] text-amber-600 leading-normal font-semibold">
              Your vendor application is submitted and is being verified by Admin moderators. Once verified, your shop catalog will automatically go live.
            </p>
          </div>
        </div>
      )}

      {/* ── Welcome Title ── */}
      <div className="space-y-1 pt-1">
        <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">
          Welcome back , {session?.user?.name ? session.user.name.split(' ')[0] : 'Bishop'} !
        </h1>
        <p className="text-xs text-gray-400">
          Here’s Your Current Sales Overview
        </p>
      </div>

      {/* ── KPI Cards Row (Novanest borderless layout with exact 12px card radius) ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card 1: AVG. Order Value (Novanest Colored solid style -> Pink brand theme color, borderless, rounded 12px) */}
        <div className="bg-pink-600 text-white rounded-[12px] p-5 flex flex-col justify-between h-[120px] shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-white/80 uppercase tracking-wider">AVG . Order Value</span>
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white">
              <Database className="h-4 w-4" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold">{formatPrice(statsCalc.avgOrderValue)}</h3>
          </div>
        </div>

        {/* Card 2: Total Orders (White background, borderless, grey icons, rounded 12px) */}
        <div className="bg-white rounded-[12px] p-5 flex flex-col justify-between h-[120px] shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-gray-455 uppercase tracking-wider">Total Orders</span>
            <div className="w-8 h-8 rounded-full border border-gray-150 flex items-center justify-center text-gray-400">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{statsCalc.totalOrders}</h3>
          </div>
        </div>

        {/* Card 3: Lifetime Value (White background, borderless, animated dotted loader icon, rounded 12px) */}
        <div className="bg-white rounded-[12px] p-5 flex flex-col justify-between h-[120px] shadow-[0_2px_8px_rgba(0,0,0,0.02)]">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-gray-455 uppercase tracking-wider">Lifetime Value</span>
            <div className="w-8 h-8 rounded-full border border-gray-150 flex items-center justify-center text-gray-400">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-dashed border-gray-400" />
            </div>
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">{formatPrice(statsCalc.totalSales)}</h3>
          </div>
        </div>

      </div>

      {/* ── Middle Row: Sales Overtime Chart (Left) & Top Selling Product (Right) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sales Overtime (Revenue in Pink, Orders in Slate, rounded 12px) */}
        <div className="lg:col-span-7 bg-white rounded-[12px] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.02)] space-y-4 relative">
          <div className="flex justify-between items-center pb-1">
            <span className="text-xs font-bold text-gray-800">Sales Overtime</span>
            
            <div className="flex items-center gap-4 text-[9px] font-bold relative">
              {chartView !== 'orders' && (
                <div className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-pink-500" />
                  <span className="text-gray-455">Revenue</span>
                </div>
              )}
              {chartView !== 'revenue' && (
                <div className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  <span className="text-gray-455">Order</span>
                </div>
              )}
              
              {/* Sliders settings button triggers filtering menu */}
              <div className="relative">
                <button 
                  onClick={() => setShowChartFilter(!showChartFilter)}
                  className="p-1 hover:bg-gray-50 rounded-lg text-gray-400 cursor-pointer"
                  title="Filter Chart Lines"
                >
                  <Sliders className="h-3.5 w-3.5 transform rotate-90" />
                </button>

                {showChartFilter && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowChartFilter(false)} />
                    <div className="absolute right-0 top-6 w-32 bg-white border border-gray-150 rounded-lg shadow-lg py-1 z-20 text-[10px] font-bold text-gray-700 text-left">
                      <button
                        onClick={() => { setChartView('both'); setShowChartFilter(false); }}
                        className={`w-full px-3 py-1.5 hover:bg-gray-50 text-left cursor-pointer ${chartView === 'both' ? 'text-pink-600 font-extrabold' : ''}`}
                      >
                        Show Both Lines
                      </button>
                      <button
                        onClick={() => { setChartView('revenue'); setShowChartFilter(false); }}
                        className={`w-full px-3 py-1.5 hover:bg-gray-50 text-left cursor-pointer ${chartView === 'revenue' ? 'text-pink-600 font-extrabold' : ''}`}
                      >
                        Revenue Only
                      </button>
                      <button
                        onClick={() => { setChartView('orders'); setShowChartFilter(false); }}
                        className={`w-full px-3 py-1.5 hover:bg-gray-50 text-left cursor-pointer ${chartView === 'orders' ? 'text-pink-600 font-extrabold' : ''}`}
                      >
                        Orders Only
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* SVG Line Graph */}
          <div className="relative h-[155px] w-full pt-4">
            
            {/* Tooltip on August */}
            {statsCalc.totalSales > 0 && (
              <div className="absolute top-0 left-[35%] -translate-x-1/2 bg-slate-900 text-white rounded-lg p-2.5 text-[8px] font-bold shadow z-10 flex flex-col items-center leading-normal">
                <span className="text-gray-455 border-b border-gray-800 pb-0.5 mb-0.5">Average</span>
                {chartView !== 'orders' && (
                  <span className="flex justify-between gap-3"><span>Aug 2023</span> <span className="text-pink-400">$5.8k</span></span>
                )}
                {chartView !== 'revenue' && (
                  <span className="flex justify-between gap-3"><span>Aug 2023</span> <span className="text-slate-400">$8.8k</span></span>
                )}
                <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 absolute bottom-[-3px] left-1/2 -translate-x-1/2" />
              </div>
            )}

            <svg className="w-full h-full overflow-visible" viewBox="0 0 600 130">
              <line x1="0" y1="20" x2="600" y2="20" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3" />
              <line x1="0" y1="55" x2="600" y2="55" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3" />
              <line x1="0" y1="90" x2="600" y2="90" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3" />
              <line x1="0" y1="125" x2="600" y2="125" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="3" />

              {/* Dotted guideline */}
              {statsCalc.totalSales > 0 && (
                <>
                  <line x1="265" y1="10" x2="265" y2="130" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2" />
                  {chartView !== 'orders' && (
                    <circle cx="265" cy={chartParams.getRevenueY(monthlyData[3]?.revenue || 0)} r="4" fill="#db2777" stroke="#fff" strokeWidth="2" />
                  )}
                  {chartView !== 'revenue' && (
                    <circle cx="265" cy={chartParams.getOrdersY(monthlyData[3]?.ordersCount || 0)} r="4" fill="#94a3b8" stroke="#fff" strokeWidth="2" />
                  )}
                </>
              )}

              {/* Pink Line (Revenue) & Slate Line (Orders) conditionally rendered */}
              {chartView !== 'orders' && (
                <path d={chartParams.revenuePath} fill="none" stroke="#db2777" strokeWidth="2" />
              )}
              {chartView !== 'revenue' && (
                <path d={chartParams.ordersPath} fill="none" stroke="#94a3b8" strokeWidth="1.5" />
              )}

              {/* Month label X-Axis */}
              {monthlyData.map((m, idx) => (
                <text 
                  key={idx}
                  x={chartParams.xCoords[idx]} 
                  y="145" 
                  fill="#94a3b8" 
                  fontSize="9" 
                  textAnchor="middle" 
                  fontWeight="bold"
                >
                  {m.name}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Top Selling Products List (rounded 12px, See All Product removed) ── */}
        <div className="lg:col-span-5 bg-white rounded-[12px] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div className="flex justify-between items-center pb-2">
            <span className="text-xs font-bold text-gray-800">Top Selling Product</span>
          </div>

          <div className="space-y-4 py-2 flex-1 flex flex-col justify-center">
            {topSellingProducts.length === 0 ? (
              <p className="text-[10px] text-gray-400 text-center italic py-8">No dynamic sales recorded yet.</p>
            ) : (
              topSellingProducts.map((p) => (
                <div key={p._id} className="flex items-center justify-between text-xs border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-gray-50 border border-gray-100 flex-shrink-0">
                      <img src={p.image} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-xs truncate max-w-[150px]" title={p.name}>{p.name}</p>
                      <p className="text-[9px] text-gray-400 font-semibold mt-0.5">{p.salesCount} Sales</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Available
                    </span>
                    <p className="text-[9px] text-gray-400 font-semibold mt-1">{p.stock} Stocks Remaining</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* ── Bottom Section: Latest Orders Table (rounded 12px, Customize/Filter removed) ── */}
      <div className="bg-white rounded-[12px] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.02)] space-y-4">
        
        <div className="flex justify-between items-center pb-2">
          <span className="text-xs font-bold text-gray-800">Latest Orders</span>
          
          <div className="flex items-center gap-4 text-[10px] font-bold text-gray-500">
            {/* Only export remains and handles dynamic order exports */}
            <button 
              onClick={handleExportOrders}
              className="border border-pink-100 text-pink-600 hover:bg-pink-50 px-3.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              Export
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-slate-50/10 text-gray-400 font-semibold text-[10px] uppercase tracking-wider">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Order Date</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-650 font-semibold">
              {latestOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No recent checkout orders recorded yet.
                  </td>
                </tr>
              ) : (
                latestOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-3.5 px-4 text-gray-900 font-bold">
                      {o.shortId}
                    </td>
                    <td className="py-3.5 px-4 text-gray-900 font-bold">
                      {o.productName}
                    </td>
                    <td className="py-3.5 px-4 text-gray-455 font-semibold">
                      {o.dateStr}
                    </td>
                    <td className="py-3.5 px-4 text-gray-900 font-bold">
                      {formatPrice(o.price)}
                    </td>
                    <td className="py-3.5 px-4 text-gray-455 font-semibold">
                      {o.paymentMethod}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-xs font-semibold ${
                        o.status === 'Completed' ? 'text-emerald-600' : 'text-pink-600'
                      }`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <MoreVertical className="h-4 w-4 text-gray-400 hover:text-gray-700 cursor-pointer mx-auto" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}
