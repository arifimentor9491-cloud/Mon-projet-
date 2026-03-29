import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, Calendar, CalendarDays, CalendarRange, Receipt, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

function formatCHF(amount) {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    minimumFractionDigits: 2,
  }).format(amount || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('de-CH', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }) + ' ' + d.toLocaleTimeString('de-CH', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Dashboard() {
  const { user, api } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentSales, setRecentSales] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsData, salesData] = await Promise.all([
          api.get('/sales/stats/summary'),
          api.get('/sales?limit=5'),
        ]);
        setStats(statsData);
        setRecentSales(Array.isArray(salesData) ? salesData.slice(0, 5) : (salesData.sales || []).slice(0, 5));
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Ventes du jour",
      value: formatCHF(stats?.today?.total || stats?.dailyTotal || 0),
      count: stats?.today?.count || stats?.dailyCount || 0,
      icon: Calendar,
      color: 'bg-indigo-500',
    },
    {
      label: "Ventes de la semaine",
      value: formatCHF(stats?.week?.total || stats?.weeklyTotal || 0),
      count: stats?.week?.count || stats?.weeklyCount || 0,
      icon: CalendarDays,
      color: 'bg-emerald-500',
    },
    {
      label: "Ventes du mois",
      value: formatCHF(stats?.month?.total || stats?.monthlyTotal || 0),
      count: stats?.month?.count || stats?.monthlyCount || 0,
      icon: CalendarRange,
      color: 'bg-amber-500',
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-800">
          Bonjour, {user?.fullName || user?.username} !
        </h1>
        <p className="text-slate-500 mt-1">
          Voici le résumé de votre activité
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {statCards.map((card) => (
          <div key={card.label} className="card flex items-start gap-4">
            <div className={`${card.color} p-3 rounded-xl text-white flex-shrink-0`}>
              <card.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">{card.value}</p>
              <p className="text-xs text-slate-400 mt-1">
                {card.count} vente{card.count !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sales */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800">Dernières ventes</h2>
            <Link
              to="/ventes"
              className="text-sm text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              Voir tout <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {recentSales.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Receipt className="w-10 h-10 mx-auto mb-2 opacity-50" />
              <p>Aucune vente récente</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div
                  key={sale._id || sale.id}
                  className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-700">
                      {sale.clientName || 'Client anonyme'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatDate(sale.createdAt || sale.date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800">
                      {formatCHF(sale.totalTTC || sale.total)}
                    </p>
                    <p className="text-xs text-slate-400 capitalize">
                      {sale.paymentMethod || sale.payment}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Action */}
        <div className="card flex flex-col items-center justify-center text-center py-10">
          <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
            <TrendingUp className="w-8 h-8 text-indigo-600" />
          </div>
          <h2 className="text-lg font-semibold text-slate-800 mb-2">Nouvelle vente</h2>
          <p className="text-sm text-slate-500 mb-6">
            Accédez à la caisse pour enregistrer une nouvelle vente
          </p>
          <Link to="/caisse" className="btn-primary px-6">
            Ouvrir la caisse
          </Link>
        </div>
      </div>
    </div>
  );
}
