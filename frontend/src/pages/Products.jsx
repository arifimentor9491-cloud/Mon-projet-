import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Package, Plus, Pencil, Trash2, X, Search } from 'lucide-react';

function formatCHF(amount) {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    minimumFractionDigits: 2,
  }).format(amount || 0);
}

const emptyProduct = {
  name: '',
  category: '',
  price: '',
  tvaRate: '7.7',
  stock: '',
  active: true,
};

export default function Products() {
  const { api } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState({ ...emptyProduct });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [productsData, categoriesData] = await Promise.all([
        api.get('/products'),
        api.get('/categories').catch(() => []),
      ]);
      setProducts(Array.isArray(productsData) ? productsData : productsData.products || []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : categoriesData.categories || []);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingProduct(null);
    setForm({ ...emptyProduct });
    setError('');
    setShowModal(true);
  }

  function openEdit(product) {
    setEditingProduct(product);
    setForm({
      name: product.name || '',
      category: product.category?._id || product.category?.id || product.category || '',
      price: product.price?.toString() || '',
      tvaRate: product.tvaRate?.toString() || '7.7',
      stock: product.stock?.toString() || '',
      active: product.active !== false,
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
      stock: form.stock !== '' ? parseInt(form.stock, 10) : undefined,
      active: form.active,
    };

    if (!payload.name || isNaN(payload.price) || payload.price < 0) {
      setError('Veuillez remplir tous les champs obligatoires');
      setSubmitting(false);
      return;
    }

    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id || editingProduct.id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      setShowModal(false);
      await fetchData();
    } catch (err) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(product) {
    if (!confirm(`Voulez-vous vraiment désactiver le produit "${product.name}" ?`)) return;

    try {
      await api.delete(`/products/${product._id || product.id}`);
      await fetchData();
    } catch (err) {
      alert(err.message || 'Erreur lors de la suppression');
    }
  }

  const filtered = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      (typeof p.category === 'string'
        ? p.category.toLowerCase()
        : p.category?.name?.toLowerCase() || ''
      ).includes(search.toLowerCase())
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
          <h1 className="text-2xl font-bold text-slate-800">Produits</h1>
          <p className="text-sm text-slate-500 mt-1">{products.length} produit{products.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Nouveau produit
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
          placeholder="Rechercher un produit..."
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
                <th className="table-header px-5 py-3 text-right">Stock</th>
                <th className="table-header px-5 py-3">Statut</th>
                <th className="table-header px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>Aucun produit trouvé</p>
                  </td>
                </tr>
              ) : (
                filtered.map((product) => (
                  <tr key={product._id || product.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 text-sm font-medium text-slate-800">{product.name}</td>
                    <td className="px-5 py-3 text-sm text-slate-600">
                      {typeof product.category === 'object' ? product.category?.name : product.category || '-'}
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-800 text-right font-medium">
                      {formatCHF(product.price)}
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-600 text-right">
                      {product.tvaRate || 7.7}%
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-600 text-right">
                      {product.stock !== undefined ? product.stock : '-'}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          product.active !== false
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {product.active !== false ? 'Actif' : 'Inactif'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEdit(product)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
                          title="Modifier"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product)}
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
                {editingProduct ? 'Modifier le produit' : 'Nouveau produit'}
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Stock</label>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="input-field"
                  placeholder="Laisser vide si non suivi"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="product-active"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                />
                <label htmlFor="product-active" className="text-sm text-slate-700">
                  Produit actif
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">
                  Annuler
                </button>
                <button type="submit" disabled={submitting} className="btn-primary flex-1">
                  {submitting ? 'Enregistrement...' : editingProduct ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
