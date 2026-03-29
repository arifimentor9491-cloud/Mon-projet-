import { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../context/AuthContext';
import { Receipt, ChevronDown, ChevronUp, Filter, Calendar } from 'lucide-react';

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
  return (
    d.toLocaleDateString('de-CH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }) +
    ' ' +
    d.toLocaleTimeString('de-CH', {
      hour: '2-digit',
      minute: '2-digit',
    })
  );
}

function getDateRange(filter) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (filter) {
    case 'today': {
      return { start: today.toISOString(), end: now.toISOString() };
    }
    case 'week': {
      const dayOfWeek = today.getDay();
      const monday = new Date(today);
      monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
      return { start: monday.toISOString(), end: now.toISOString() };
    }
    case 'month': {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: firstDay.toISOString(), end: now.toISOString() };
    }
    default:
      return {};
  }
}

export default function Sales() {
  const { api, isAdmin } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('today');
  const [expandedId, setExpandedId] = useState(null);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  useEffect(() => {
    fetchSales();
  }, [dateFilter, customStart, customEnd]);

  async function fetchSales() {
    setLoading(true);
    try {
      let query = '';
      if (dateFilter === 'custom') {
        const params = new URLSearchParams();
        if (customStart) params.set('startDate', new Date(customStart).toISOString());
        if (customEnd) {
          const end = new Date(customEnd);
          end.setHours(23, 59, 59, 999);
          params.set('endDate', end.toISOString());
        }
        query = params.toString() ? `?${params.toString()}` : '';
      } else {
        const range = getDateRange(dateFilter);
        if (range.start) {
          const params = new URLSearchParams();
          params.set('startDate', range.start);
          params.set('endDate', range.end);
          query = `?${params.toString()}`;
        }
      }

      const data = await api.get(`/sales${query}`);
      const salesArr = Array.isArray(data) ? data : data.sales || [];
      setSales(salesArr);
    } catch (err) {
      console.error('Failed to load sales:', err);
    } finally {
      setLoading(false);
    }
  }

  function toggleExpand(id) {
    setExpandedId(expandedId === id ? null : id);
  }

  const filterOptions = [
    { value: 'today', label: "Aujourd'hui" },
    { value: 'week', label: 'Cette semaine' },
    { value: 'month', label: 'Ce mois' },
    { value: 'custom', label: 'Personnalisé' },
  ];

  const totalFiltered = sales.reduce((sum, s) => sum + (s.totalTTC || s.total || 0), 0);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Historique des ventes</h1>
          <p className="text-sm text-slate-500 mt-1">
            {sales.length} vente{sales.length !== 1 ? 's' : ''} &mdash; Total : {formatCHF(totalFiltered)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <Filter className="w-4 h-4 text-slate-400" />
          {filterOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDateFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                dateFilter === opt.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {dateFilter === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-500">Du :</label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="input-field text-sm w-auto"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-slate-500">Au :</label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="input-field text-sm w-auto"
              />
            </div>
          </div>
        )}
      </div>

      {/* Sales Table */}
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : sales.length === 0 ? (
        <div className="card text-center py-12">
          <Receipt className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-slate-500">Aucune vente pour cette période</p>
        </div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="table-header px-5 py-3">Date</th>
                  {isAdmin && <th className="table-header px-5 py-3">Collaborateur</th>}
                  <th className="table-header px-5 py-3">Client</th>
                  <th className="table-header px-5 py-3 text-right">Total TTC</th>
                  <th className="table-header px-5 py-3">Paiement</th>
                  <th className="table-header px-5 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((sale) => {
                  const saleId = sale._id || sale.id;
                  const isExpanded = expandedId === saleId;

                  return (
                    <Fragment key={saleId}>
                      <tr
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                        onClick={() => toggleExpand(saleId)}
                      >
                        <td className="px-5 py-3 text-sm text-slate-700 whitespace-nowrap">
                          {formatDate(sale.createdAt || sale.date)}
                        </td>
                        {isAdmin && (
                          <td className="px-5 py-3 text-sm text-slate-700">
                            {sale.user?.fullName || sale.user?.username || sale.userName || '-'}
                          </td>
                        )}
                        <td className="px-5 py-3 text-sm text-slate-700">
                          {sale.clientName || 'Anonyme'}
                        </td>
                        <td className="px-5 py-3 text-sm font-semibold text-slate-800 text-right">
                          {formatCHF(sale.totalTTC || sale.total)}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              sale.paymentMethod === 'Carte' || sale.payment === 'Carte'
                                ? 'bg-blue-100 text-blue-700'
                                : sale.paymentMethod === 'Espèces' || sale.payment === 'Espèces'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-purple-100 text-purple-700'
                            }`}
                          >
                            {sale.paymentMethod || sale.payment}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={isAdmin ? 6 : 5} className="bg-slate-50 px-5 py-4">
                            <div className="max-w-lg">
                              <h4 className="text-sm font-semibold text-slate-700 mb-2">
                                Détail de la vente
                              </h4>
                              <div className="space-y-1">
                                {(sale.items || []).map((item, i) => (
                                  <div key={i} className="flex justify-between text-sm">
                                    <span className="text-slate-600">
                                      {item.quantity}x {item.name}
                                    </span>
                                    <span className="font-medium text-slate-800">
                                      {formatCHF(
                                        item.total || item.unitPrice * item.quantity
                                      )}
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="border-t border-slate-200 mt-2 pt-2 space-y-0.5">
                                <div className="flex justify-between text-xs text-slate-500">
                                  <span>Sous-total HT</span>
                                  <span>{formatCHF(sale.subtotalHT)}</span>
                                </div>
                                <div className="flex justify-between text-xs text-slate-500">
                                  <span>TVA</span>
                                  <span>{formatCHF(sale.totalTVA)}</span>
                                </div>
                                <div className="flex justify-between text-sm font-bold text-slate-800">
                                  <span>Total TTC</span>
                                  <span>{formatCHF(sale.totalTTC || sale.total)}</span>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
