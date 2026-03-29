import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Scissors, Plus, Pencil, Trash2, X, Search, Clock } from 'lucide-react';

function formatCHF(amount) {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    minimumFractionDigits: 2,
  }).format(amount || 0);
}

const emptyService = {
  name: '',
  category: '',
  price: '',
  tvaRate: '7.7',
  duration: '',
  active: true,
};

export default function Services() {
  const { api } = useAuth();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [form, setForm] = useState({ ...emptyService });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [servicesData, categoriesData] = await Promise.all([
        api.get('/services'),
        api.get('/categories').catch(() => []),
      ]);
      setServices(Array.isArray(servicesData) ? servicesData : servicesData.services || []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : categoriesData.categories || []);
    } catch (err) {
      console.error('Failed to load services:', err);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingService(null);
    setForm({ ...emptyService });
    setError('');
    setShowModal(true);
  }

  function openEdit(service) {
    setEditingService(service);
    setForm({
      name: service.name || '',
      category: service.category?._id || service.category?.id || service.category || '',
      price: service.price?.toString() || '',
      tvaRate: service.tvaRate?.toString() || '7.7',
      duration: service.duration?.toString() || '',
      active: service.active !== false,
    });
    setError('');
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      category: form.category || undefined,
      price: parseFloat(form.price),
      tvaRate: parseFloat(form.tvaRate),
      duration: form.duration ? parseInt(form.duration, 10) : undefined,
      active: form.active,
    };

    if (!payload.name || isNaN(payload.price) || payload.price < 0) {
      setError('Veuillez remplir tous les champs obligatoires');
      setSubmitting(false);
      return;
    }

    try {
      if (editingService) {
        await api.put(`/services/${editingService._id || editingService.id}`, payload);
      } else {
        await api.post('/services', payload);
      }
      setShowModal(false);
      await fetchData();
    } catch (err) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(service) {
    if (!confirm(`Voulez-vous vraiment désactiver le service "${service.name}" ?`)) return;

    try {
      await api.delete(`/services/${service._id || service.id}`);
      await fetchData();
    } catch (err) {
      alert(err.message || 'Erreur lors de la suppression');
    }
  }

  const filtered = services.filter(
    (s) =>
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      (typeof s.category === 'object' ? s.category?.name?.toLowerCase() : s.category?.toLowerCase() || '').includes(
        search.toLowerCase()
      )
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Services</h1>
          <p className="text-sm text-slate-500 mt-1">{services.length} service{services.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Nouveau service
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input-field pl-10"
          placeholder="Rechercher un service..."
        />
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="table-header px-5 py-3">Nom</th>
                <th className="table-header px-5 py-3">Catégorie</th>
                <th className="table-header px-5 py-3 text-right">Prix</th>
                <th className="table-header px-5 py-3 text-right">TVA</th>
                <th className="table-header px-5 py-3 text-right">Durée</th>
                <th className="table-header px-5 py-3">Statut</th>
                <th className="table-header px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    <Scissors className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>Aucun service trouvé</p>
                  </td>
                </tr>
              ) : (
                filtered.map((service) => (
                  <tr key={service._id || service.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 text-sm font-medium text-slate-800">{service.name}</td>
                    <td className="px-5 py-3 text-sm text-slate-600">
                      {typeof service.category === 'object' ? service.category?.name : service.category || '-'}
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-800 text-right font-medium">
                      {formatCHF(service.price)}
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-600 text-right">
                      {service.tvaRate || 7.7}%
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-600 text-right">
                      {service.duration ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {service.duration} min
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          service.active !== false
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {service.active !== false ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(service)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
                          title="Modifier"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(service)}
                          className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 z-10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-slate-800">
                {editingService ? 'Modifier le service' : 'Nouveau service'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nom *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Catégorie</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="input-field"
                >
                  <option value="">-- Aucune --</option>
                  {categories.map((cat) => (
                    <option key={cat._id || cat.id} value={cat._id || cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Prix (CHF) *</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Taux TVA (%)</label>
                  <select
                    value={form.tvaRate}
                    onChange={(e) => setForm({ ...form, tvaRate: e.target.value })}
                    className="input-field"
                  >
                    <option value="7.7">7.7% (normal)</option>
                    <option value="2.5">2.5% (réduit)</option>
                    <option value="3.7">3.7% (hébergement)</option>
                    <option value="0">0% (exonéré)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Durée (minutes)</label>
                <input
                  type="number"
                  min="0"
                  step="5"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="input-field"
                  placeholder="Ex: 30"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="service-active"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                />
                <label htmlFor="service-active" className="text-sm text-slate-700">
                  Service actif
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">
                  Annuler
                </button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Enregistrement...' : editingService ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
