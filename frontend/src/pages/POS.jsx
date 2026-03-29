import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Scissors,
  Package,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Smartphone,
  CheckCircle,
  ShoppingCart,
  X,
  ChevronUp,
} from 'lucide-react';

function formatCHF(amount) {
  return new Intl.NumberFormat('de-CH', {
    style: 'currency',
    currency: 'CHF',
    minimumFractionDigits: 2,
  }).format(amount || 0);
}

export default function POS() {
  const { api } = useAuth();
  const [services, setServices] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('services');
  const [cart, setCart] = useState([]);
  const [clientName, setClientName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Carte');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const [servicesData, productsData] = await Promise.all([
          api.get('/services'),
          api.get('/products'),
        ]);
        setServices(Array.isArray(servicesData) ? servicesData : servicesData.services || []);
        setProducts(Array.isArray(productsData) ? productsData : productsData.products || []);
      } catch (err) {
        console.error('Failed to load items:', err);
        setError('Erreur lors du chargement des donnees');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  function addToCart(item, type) {
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (ci) => ci.itemId === (item._id || item.id) && ci.type === type
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          itemId: item._id || item.id,
          name: item.name,
          price: item.price,
          tvaRate: item.tvaRate || 8.1,
          type,
          quantity: 1,
        },
      ];
    });
  }

  function updateQuantity(index, delta) {
    setCart((prev) => {
      const updated = [...prev];
      const newQty = updated[index].quantity + delta;
      if (newQty <= 0) {
        updated.splice(index, 1);
      } else {
        updated[index] = { ...updated[index], quantity: newQty };
      }
      return updated;
    });
  }

  function removeFromCart(index) {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }

  function clearCart() {
    setCart([]);
    setClientName('');
    setPaymentMethod('Carte');
  }

  const subtotalHT = cart.reduce((sum, item) => {
    const ht = (item.price / (1 + item.tvaRate / 100)) * item.quantity;
    return sum + ht;
  }, 0);

  const totalTVA = cart.reduce((sum, item) => {
    const ht = item.price / (1 + item.tvaRate / 100);
    const tva = (item.price - ht) * item.quantity;
    return sum + tva;
  }, 0);

  const totalTTC = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  async function handleSubmit() {
    if (cart.length === 0) return;
    setSubmitting(true);
    setError('');

    try {
      const saleData = {
        items: cart.map((item) => ({
          itemId: item.itemId,
          itemType: item.type,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.price,
          tvaRate: item.tvaRate,
          total: item.price * item.quantity,
        })),
        clientName: clientName.trim() || undefined,
        paymentMethod,
        subtotalHT: Math.round(subtotalHT * 100) / 100,
        totalTVA: Math.round(totalTVA * 100) / 100,
        totalTTC: Math.round(totalTTC * 100) / 100,
      };

      const result = await api.post('/sales', saleData);
      setSuccess({
        ...saleData,
        id: result._id || result.id || result.sale?._id || result.sale?.id,
      });
      setCart([]);
      setClientName('');
      setPaymentMethod('Carte');
      setCartOpen(false);
    } catch (err) {
      setError(err.message || "Erreur lors de l'encaissement");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Success screen
  if (success) {
    return (
      <div className="max-w-md mx-auto mt-4 sm:mt-8">
        <div className="card text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">Vente enregistree !</h2>
          <p className="text-slate-500 mb-6">
            {success.clientName ? `Client : ${success.clientName}` : 'Client anonyme'}
          </p>

          <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left">
            <h3 className="text-sm font-semibold text-slate-600 mb-3">Recapitulatif</h3>
            {success.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm py-1">
                <span className="text-slate-600">
                  {item.quantity}x {item.name}
                </span>
                <span className="font-medium text-slate-800">
                  {formatCHF(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
            <div className="border-t border-slate-200 mt-3 pt-3 space-y-1">
              <div className="flex justify-between text-sm text-slate-500">
                <span>Sous-total HT</span>
                <span>{formatCHF(success.subtotalHT)}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-500">
                <span>TVA</span>
                <span>{formatCHF(success.totalTVA)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-800 pt-1">
                <span>Total TTC</span>
                <span>{formatCHF(success.totalTTC)}</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-200 text-sm text-slate-500">
              Paiement : {success.paymentMethod}
            </div>
          </div>

          <button
            onClick={() => setSuccess(null)}
            className="btn-primary w-full py-3 text-base"
          >
            Nouvelle vente
          </button>
        </div>
      </div>
    );
  }

  const activeServices = services.filter((s) => s.active !== false && s.status !== 'inactive');
  const activeProducts = products.filter((p) => p.active !== false && p.status !== 'inactive');

  const paymentMethods = [
    { value: 'Especes', label: 'Especes', icon: Banknote },
    { value: 'Carte', label: 'Carte', icon: CreditCard },
    { value: 'TWINT', label: 'TWINT', icon: Smartphone },
  ];

  return (
    <div className="relative">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-800 mb-4">Caisse</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Items Grid */}
        <div className="lg:col-span-2">
          {/* Tabs */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setActiveTab('services')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'services'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Scissors className="w-4 h-4" />
              Services ({activeServices.length})
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'products'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Package className="w-4 h-4" />
              Produits ({activeProducts.length})
            </button>
          </div>

          {/* Items Grid - larger touch targets on mobile */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {activeTab === 'services' &&
              activeServices.map((service) => (
                <button
                  key={service._id || service.id}
                  onClick={() => addToCart(service, 'service')}
                  className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 text-left hover:border-indigo-300 active:scale-[0.97] hover:shadow-md transition-all duration-200 group touch-manipulation"
                >
                  <div className="w-10 h-10 sm:w-8 sm:h-8 bg-indigo-50 rounded-lg flex items-center justify-center mb-2 sm:mb-3 group-hover:bg-indigo-100 transition-colors">
                    <Scissors className="w-5 h-5 sm:w-4 sm:h-4 text-indigo-600" />
                  </div>
                  <p className="text-sm font-medium text-slate-800 mb-1 line-clamp-2">
                    {service.name}
                  </p>
                  {service.duration && (
                    <p className="text-xs text-slate-400 mb-1">{service.duration} min</p>
                  )}
                  <p className="text-sm font-bold text-indigo-600">{formatCHF(service.price)}</p>
                </button>
              ))}

            {activeTab === 'products' &&
              activeProducts.map((product) => (
                <button
                  key={product._id || product.id}
                  onClick={() => addToCart(product, 'product')}
                  disabled={product.stock !== undefined && product.stock <= 0}
                  className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 text-left hover:border-indigo-300 active:scale-[0.97] hover:shadow-md transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                >
                  <div className="w-10 h-10 sm:w-8 sm:h-8 bg-emerald-50 rounded-lg flex items-center justify-center mb-2 sm:mb-3 group-hover:bg-emerald-100 transition-colors">
                    <Package className="w-5 h-5 sm:w-4 sm:h-4 text-emerald-600" />
                  </div>
                  <p className="text-sm font-medium text-slate-800 mb-1 line-clamp-2">
                    {product.name}
                  </p>
                  {product.stock !== undefined && (
                    <p className="text-xs text-slate-400 mb-1">Stock : {product.stock}</p>
                  )}
                  <p className="text-sm font-bold text-emerald-600">{formatCHF(product.price)}</p>
                </button>
              ))}

            {activeTab === 'services' && activeServices.length === 0 && (
              <div className="col-span-full text-center py-12 text-slate-400">
                <Scissors className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p>Aucun service disponible</p>
              </div>
            )}

            {activeTab === 'products' && activeProducts.length === 0 && (
              <div className="col-span-full text-center py-12 text-slate-400">
                <Package className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p>Aucun produit disponible</p>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Cart - always visible on large screens */}
        <div className="hidden lg:block lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 sticky top-4">
            <CartContent
              cart={cart}
              cartCount={cartCount}
              subtotalHT={subtotalHT}
              totalTVA={totalTVA}
              totalTTC={totalTTC}
              clientName={clientName}
              setClientName={setClientName}
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
              paymentMethods={paymentMethods}
              updateQuantity={updateQuantity}
              removeFromCart={removeFromCart}
              clearCart={clearCart}
              handleSubmit={handleSubmit}
              submitting={submitting}
            />
          </div>
        </div>
      </div>

      {/* Mobile: Floating cart button */}
      {cart.length > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-20 right-4 z-20 lg:hidden bg-indigo-600 text-white rounded-2xl px-5 py-3.5 shadow-lg shadow-indigo-200 flex items-center gap-3 active:scale-95 transition-transform touch-manipulation"
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="font-semibold">{formatCHF(totalTTC)}</span>
          <span className="bg-white/20 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {cartCount}
          </span>
        </button>
      )}

      {/* Mobile: Cart bottom sheet */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setCartOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl max-h-[90vh] flex flex-col animate-slide-up">
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 bg-slate-300 rounded-full" />
            </div>
            <div className="overflow-y-auto flex-1 overscroll-contain">
              <CartContent
                cart={cart}
                cartCount={cartCount}
                subtotalHT={subtotalHT}
                totalTVA={totalTVA}
                totalTTC={totalTTC}
                clientName={clientName}
                setClientName={setClientName}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                paymentMethods={paymentMethods}
                updateQuantity={updateQuantity}
                removeFromCart={removeFromCart}
                clearCart={clearCart}
                handleSubmit={handleSubmit}
                submitting={submitting}
                onClose={() => setCartOpen(false)}
                isMobile
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CartContent({
  cart,
  cartCount,
  subtotalHT,
  totalTVA,
  totalTTC,
  clientName,
  setClientName,
  paymentMethod,
  setPaymentMethod,
  paymentMethods,
  updateQuantity,
  removeFromCart,
  clearCart,
  handleSubmit,
  submitting,
  onClose,
  isMobile,
}) {
  return (
    <>
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-slate-600" />
          <h2 className="font-semibold text-slate-800">
            Ticket {cartCount > 0 && `(${cartCount})`}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              Vider
            </button>
          )}
          {isMobile && onClose && (
            <button onClick={onClose} className="p-1 text-slate-400">
              <ChevronUp className="w-5 h-5 rotate-180" />
            </button>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="px-5 py-3">
        {cart.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Aucun article</p>
            <p className="text-xs mt-1">Cliquez sur un service ou produit</p>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.map((item, index) => (
              <div key={index} className="flex items-start gap-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{item.name}</p>
                  <p className="text-xs text-slate-400">{formatCHF(item.price)} / unite</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateQuantity(index, -1)}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition-colors touch-manipulation"
                  >
                    <Minus className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold text-slate-800">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => updateQuantity(index, 1)}
                    className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 active:bg-slate-300 flex items-center justify-center transition-colors touch-manipulation"
                  >
                    <Plus className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                </div>
                <div className="text-right flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                    {formatCHF(item.price * item.quantity)}
                  </span>
                  <button
                    onClick={() => removeFromCart(index)}
                    className="p-1 text-slate-300 hover:text-red-500 active:text-red-600 transition-colors touch-manipulation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Totals & Payment */}
      {cart.length > 0 && (
        <div className="border-t border-slate-200 px-5 py-4 space-y-4">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-slate-500">
              <span>Sous-total HT</span>
              <span>{formatCHF(subtotalHT)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>TVA</span>
              <span>{formatCHF(totalTVA)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-slate-800 pt-1.5 border-t border-slate-100">
              <span>Total TTC</span>
              <span>{formatCHF(totalTTC)}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Nom du client (optionnel)
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="input-field text-sm"
              placeholder="Ex: Mme Dupont"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-2">
              Mode de paiement
            </label>
            <div className="grid grid-cols-3 gap-2">
              {paymentMethods.map((pm) => (
                <button
                  key={pm.value}
                  onClick={() => setPaymentMethod(pm.value)}
                  className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl text-xs font-medium transition-colors border touch-manipulation ${
                    paymentMethod === pm.value
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 active:bg-slate-100'
                  }`}
                >
                  <pm.icon className="w-5 h-5" />
                  {pm.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-success w-full py-3.5 text-base flex items-center justify-center gap-2 touch-manipulation"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Encaissement...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                Encaisser {formatCHF(totalTTC)}
              </>
            )}
          </button>
        </div>
      )}
    </>
  );
}
