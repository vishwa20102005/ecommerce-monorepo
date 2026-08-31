import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  CreditCard,
  Truck,
  CheckCircle2,
  Lock,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Check,
  AlertTriangle,
  Building,
  DollarSign,
  Cpu,
  RefreshCw,
  Banknote,
} from 'lucide-react';
import { Button } from '../components/ui/Button.js';
import {
  useCart,
  useAddressesQuery,
  createAddressApi,
  deleteAddressApi,
  setDefaultAddressApi,
  validateCheckoutApi,
  prepareCheckoutApi,
  AddressResponse,
  CartSummaryResponse,
  PreparedOrderResponse,
} from '../api/cart.js';
import {
  createPaymentOrderApi,
  createCodOrderApi,
  verifyPaymentApi,
  RazorpayOrderData,
  ConfirmedOrderData,
} from '../api/payment.js';
import { loadRazorpayScript } from '../utils/razorpay.js';
import { useAppStore } from '../store/useAppStore.js';
import { useQueryClient } from '@tanstack/react-query';

export const CheckoutPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { showToast, clearCart } = useAppStore();

  const { data: cartData, isLoading: cartLoading } = useCart();
  const { data: addresses = [], isLoading: addressesLoading } = useAddressesQuery();

  // Multi-step: 1 = Shipping Address, 2 = Delivery Option, 3 = Order Review, 4 = Payment Preparation & Settlement
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form states
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [shippingOption, setShippingOption] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod' | 'wire' | 'crypto'>('card');
  const [placingCod, setPlacingCod] = useState(false);
  const [isSimulatingSandbox, setIsSimulatingSandbox] = useState(false);

  // Address modal / form state
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    fullName: '',
    streetAddress: '',
    aptSuite: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'United States',
    phoneNumber: '',
    isDefault: false,
  });

  // Validated checkout data from backend
  const [validatedSummary, setValidatedSummary] = useState<CartSummaryResponse | null>(null);
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Prepared order session (Step 4)
  const [preparedOrder, setPreparedOrder] = useState<PreparedOrderResponse | null>(null);
  const [preparing, setPreparing] = useState(false);

  // Razorpay payment lifecycle state
  const [paymentStatus, setPaymentStatus] = useState<
    'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'CANCELLED'
  >('PENDING');
  const [razorpayOrder, setRazorpayOrder] = useState<RazorpayOrderData | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderData | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Sync selected address with default address when loaded
  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(defaultAddr.id || defaultAddr._id || '');
    }
  }, [addresses, selectedAddressId]);

  // Handle Address Submission
  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressForm.fullName || !addressForm.streetAddress || !addressForm.city) {
      showToast('Please complete all required address fields');
      return;
    }

    try {
      const created = await createAddressApi(addressForm);
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      setSelectedAddressId(created.id || created._id || '');
      setIsAddingAddress(false);
      setAddressForm({
        fullName: '',
        streetAddress: '',
        aptSuite: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'United States',
        phoneNumber: '',
        isDefault: false,
      });
      showToast('Delivery address saved to patron book');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Failed to save address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await deleteAddressApi(id);
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      showToast('Address removed');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Failed to delete address');
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultAddressApi(id);
      await queryClient.invalidateQueries({ queryKey: ['addresses'] });
      showToast('Default address updated');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Failed to set default');
    }
  };

  // Step transitions
  const proceedToStep2 = () => {
    if (!selectedAddressId) {
      showToast('Please select or add a delivery address');
      return;
    }
    setStep(2);
  };

  const proceedToStep3 = async () => {
    setValidating(true);
    setValidationError(null);
    try {
      // Security rule: Always validate stock, current prices, and recalculate totals on server
      const summary = await validateCheckoutApi({
        shippingOption,
        voucherCode: cartData?.voucherCode,
      });
      setValidatedSummary(summary);
      setStep(3);
    } catch (err: unknown) {
      setValidationError((err as Error).message || 'Stock or pricing validation failed.');
      showToast((err as Error).message || 'Validation error');
    } finally {
      setValidating(false);
    }
  };

  const proceedToStep4 = async () => {
    setPreparing(true);
    try {
      const order = await prepareCheckoutApi({
        addressId: selectedAddressId,
        shippingOption,
        paymentMethod,
        voucherCode: cartData?.voucherCode,
      });
      setPreparedOrder(order);
      setStep(4);
      showToast('Consignment session prepared and locked.');
    } catch (err: unknown) {
      showToast((err as Error).message || 'Failed to prepare checkout');
    } finally {
      setPreparing(false);
    }
  };

  // Handle Cash on Delivery Confirmation
  const handleConfirmCodOrder = async () => {
    setPlacingCod(true);
    setPaymentError(null);
    try {
      const order = await createCodOrderApi({
        addressId: selectedAddressId,
        shippingOption,
        voucherCode: cartData?.voucherCode,
      });
      setConfirmedOrder(order);
      setPaymentStatus('PAID');
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Consignment confirmed with Cash on Delivery!');
    } catch (err: unknown) {
      const msg = (err as Error).message || 'Failed to confirm Cash on Delivery order';
      setPaymentError(msg);
      showToast(msg);
    } finally {
      setPlacingCod(false);
    }
  };

  // Simulated Test Sandbox Authorization
  const handleSimulateSandboxPayment = async () => {
    if (!razorpayOrder) return;
    setPaymentStatus('PROCESSING');
    setIsSimulatingSandbox(false);
    try {
      const verified = await verifyPaymentApi({
        razorpay_order_id: razorpayOrder.orderId,
        razorpay_payment_id: `pay_sim_${Date.now().toString(36)}`,
        razorpay_signature: 'simulated_test_signature',
      });
      setConfirmedOrder(verified as ConfirmedOrderData);
      setPaymentStatus('PAID');
      clearCart();
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      showToast('Payment verified successfully! Consignment confirmed.');
    } catch (err: unknown) {
      setPaymentStatus('FAILED');
      const msg = (err as Error).message || 'Sandbox payment authorization failed';
      setPaymentError(msg);
      showToast(msg);
    }
  };

  // Official Razorpay Checkout Launcher
  const handleInitiateRazorpayPayment = async () => {
    setPaymentStatus('PROCESSING');
    setPaymentError(null);

    try {
      // 1. Generate Razorpay Order server-side with authoritative amounts & stock re-check
      const rzpData = await createPaymentOrderApi({
        addressId: selectedAddressId,
        shippingOption,
        voucherCode: cartData?.voucherCode,
      });
      setRazorpayOrder(rzpData);

      // If simulated order returned (mock key / secret not configured on backend), open test sandbox modal
      if (rzpData.isSimulated) {
        setIsSimulatingSandbox(true);
        setPaymentStatus('PENDING');
        return;
      }

      // 2. Load official Razorpay SDK script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setIsSimulatingSandbox(true);
        setPaymentStatus('PENDING');
        return;
      }

      // 3. Configure Razorpay checkout options
      const options = {
        key: rzpData.keyId || (import.meta.env.VITE_RAZORPAY_KEY_ID as string) || 'rzp_test_TVwktd76wsPiTN',
        amount: rzpData.amount,
        currency: rzpData.currency,
        name: 'New Kart',
        description: `Haute Technology Consignment ${rzpData.orderReference}`,
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200',
        order_id: rzpData.orderId,
        prefill: {
          name: rzpData.customer?.name || 'Patron Client',
          contact: rzpData.customer?.contact || '',
        },
        notes: rzpData.notes,
        theme: {
          color: '#d97706',
          backdrop_color: '#090a0f',
        },
        modal: {
          ondismiss: () => {
            setPaymentStatus('CANCELLED');
            showToast('Settlement window dismissed. Consignment items preserved.');
          },
          escape: true,
          animation: true,
        },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          try {
            // 4. Server-Side HMAC Signature Verification
            const verified = await verifyPaymentApi(response);
            setConfirmedOrder(verified as ConfirmedOrderData);
            setPaymentStatus('PAID');
            clearCart();
            queryClient.invalidateQueries({ queryKey: ['cart'] });
            showToast('Payment verified successfully! Consignment confirmed.');
          } catch (err: unknown) {
            setPaymentStatus('FAILED');
            const msg = (err as Error).message || 'Payment signature verification failed';
            setPaymentError(msg);
            showToast(msg);
          }
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on('payment.failed', (response: unknown) => {
        setPaymentStatus('FAILED');
        setPaymentError('Payment processing was declined by the settlement provider. You can retry, use the Sandbox Simulator, or switch to Cash on Delivery.');
        loggerConsole(response);
      });
      razorpayInstance.open();
    } catch (err: unknown) {
      setPaymentStatus('FAILED');
      const msg = (err as Error).message || 'Failed to initiate payment gateway';
      setPaymentError(msg);
      showToast(msg);
    }
  };

  function loggerConsole(data: unknown) {
    if (typeof console !== 'undefined') console.error('Razorpay Error Event:', data);
  }

  if (cartLoading || addressesLoading) {
    return (
      <div className="py-24 max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-mono text-slate-400">CONNECTING TO SECURE ATELIER LEDGER...</p>
      </div>
    );
  }

  if (!cartData || cartData.items.length === 0) {
    if (step !== 4 || paymentStatus !== 'PAID') {
      return (
        <div className="py-24 max-w-md mx-auto text-center space-y-6">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Consignment Bag Empty
          </h2>
          <p className="text-xs text-slate-400">
            You do not have any artifacts reserved in your bag to checkout.
          </p>
          <Link to="/products">
            <Button variant="gold" size="md">
              Return to Catalog
            </Button>
          </Link>
        </div>
      );
    }
  }

  const selectedAddress = addresses.find(
    (a) => a.id === selectedAddressId || a._id === selectedAddressId
  );

  const displaySummary = validatedSummary || cartData;
  const shippingFee = shippingOption === 'express' ? 150 : 0;

  return (
    <div className="space-y-12 pb-24 max-w-6xl mx-auto">
      {/* 4-Step Stepper Header */}
      <div className="pt-4 max-w-3xl mx-auto">
        <div className="flex items-center justify-between">
          {/* Step 1 */}
          <div
            onClick={() => step > 1 && step < 4 && setStep(1)}
            className={`flex items-center gap-2 text-xs font-semibold cursor-pointer ${
              step >= 1 ? 'text-amber-500' : 'text-slate-400'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step >= 1 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              1
            </span>
            <span className="hidden sm:inline">Address</span>
          </div>

          <div
            className={`flex-1 h-[2px] mx-2 sm:mx-4 ${
              step >= 2 ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />

          {/* Step 2 */}
          <div
            onClick={() => step > 2 && step < 4 && setStep(2)}
            className={`flex items-center gap-2 text-xs font-semibold cursor-pointer ${
              step >= 2 ? 'text-amber-500' : 'text-slate-400'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step >= 2 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              2
            </span>
            <span className="hidden sm:inline">Delivery</span>
          </div>

          <div
            className={`flex-1 h-[2px] mx-2 sm:mx-4 ${
              step >= 3 ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />

          {/* Step 3 */}
          <div
            onClick={() => (step === 4 ? null : setStep(3))}
            className={`flex items-center gap-2 text-xs font-semibold cursor-pointer ${
              step >= 3 ? 'text-amber-500' : 'text-slate-400'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step >= 3 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              3
            </span>
            <span className="hidden sm:inline">Review</span>
          </div>

          <div
            className={`flex-1 h-[2px] mx-2 sm:mx-4 ${
              step >= 4 ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />

          {/* Step 4 */}
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              step === 4 ? 'text-amber-500' : 'text-slate-400'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step === 4 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              4
            </span>
            <span className="hidden sm:inline">Settlement</span>
          </div>
        </div>
      </div>

      {/* STEP 1: SHIPPING ADDRESS */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  1. Delivery Consignment Destination
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select an authenticated delivery location or add a new secure address.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => setIsAddingAddress(!isAddingAddress)}
              >
                {isAddingAddress ? 'Cancel' : 'New Address'}
              </Button>
            </div>

            {/* Inline Add Address Form */}
            <AnimatePresence>
              {isAddingAddress && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleSaveAddress}
                  className="p-6 rounded-3xl border border-amber-500/30 bg-amber-500/5 space-y-4"
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Register New Delivery Address
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={addressForm.fullName}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, fullName: e.target.value })
                        }
                        placeholder="e.g. Lord Julian Kensington"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Phone Number</label>
                      <input
                        type="text"
                        value={addressForm.phoneNumber}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, phoneNumber: e.target.value })
                        }
                        placeholder="+1 (555) 019-2834"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-slate-400 mb-1 font-mono">Street Address *</label>
                      <input
                        type="text"
                        required
                        value={addressForm.streetAddress}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, streetAddress: e.target.value })
                        }
                        placeholder="e.g. 740 Park Avenue"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Apt / Suite / Floor</label>
                      <input
                        type="text"
                        value={addressForm.aptSuite}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, aptSuite: e.target.value })
                        }
                        placeholder="Penthouse B"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">City *</label>
                      <input
                        type="text"
                        required
                        value={addressForm.city}
                        onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                        placeholder="New York"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">State / Region *</label>
                      <input
                        type="text"
                        required
                        value={addressForm.state}
                        onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                        placeholder="NY"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Postal Code *</label>
                      <input
                        type="text"
                        required
                        value={addressForm.postalCode}
                        onChange={(e) =>
                          setAddressForm({ ...addressForm, postalCode: e.target.value })
                        }
                        placeholder="10021"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="isDefaultCheck"
                      checked={addressForm.isDefault}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, isDefault: e.target.checked })
                      }
                      className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                    />
                    <label htmlFor="isDefaultCheck" className="text-xs text-slate-300">
                      Set as primary delivery location
                    </label>
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      onClick={() => setIsAddingAddress(false)}
                    >
                      Cancel
                    </Button>
                    <Button variant="gold" size="sm" type="submit">
                      Save & Select Address
                    </Button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Address Cards List */}
            {addresses.length === 0 && !isAddingAddress ? (
              <div className="p-8 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-3">
                <Building className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  No saved addresses found
                </p>
                <p className="text-xs text-slate-400">
                  Please add your destination address to receive your consignment.
                </p>
                <Button variant="gold" size="sm" onClick={() => setIsAddingAddress(true)}>
                  Add Delivery Address
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {addresses.map((addr: AddressResponse) => {
                  const id = addr.id || addr._id || '';
                  const isSelected = selectedAddressId === id;
                  return (
                    <div
                      key={id}
                      onClick={() => setSelectedAddressId(id)}
                      className={`p-5 rounded-3xl border transition-all cursor-pointer relative ${
                        isSelected
                          ? 'border-amber-500 bg-amber-500/5 shadow-md'
                          : 'border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 dark:text-white">
                              {addr.fullName}
                            </span>
                            {addr.isDefault && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-amber-500/20 text-amber-500 font-semibold">
                                Primary
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 dark:text-slate-300">
                            {addr.streetAddress} {addr.aptSuite && `, ${addr.aptSuite}`}
                          </p>
                          <p className="text-slate-400">
                            {addr.city}, {addr.state} {addr.postalCode}
                          </p>
                          <p className="text-slate-400 font-mono text-[11px]">{addr.country}</p>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center text-slate-950">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-[11px]">
                        {!addr.isDefault ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSetDefault(id);
                            }}
                            className="text-amber-500 hover:underline font-mono"
                          >
                            Set Default
                          </button>
                        ) : (
                          <span className="text-slate-400">Default Selection</span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAddress(id);
                          }}
                          className="text-slate-400 hover:text-rose-500 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end pt-4">
              <Button
                variant="gold"
                size="lg"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                onClick={proceedToStep2}
                disabled={!selectedAddressId}
              >
                Proceed to Delivery Protocol
              </Button>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-4">
            <SummaryWidget summary={displaySummary} shippingFee={shippingFee} />
          </div>
        </div>
      )}

      {/* STEP 2: DELIVERY OPTIONS */}
      {step === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="border-b border-slate-200 dark:border-white/10 pb-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                2. Select Courier Protocol
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Every consignment is encased in hermetically sealed titanium shock cases.
              </p>
            </div>

            <div className="space-y-4">
              {/* Option A: Standard */}
              <div
                onClick={() => setShippingOption('standard')}
                className={`p-6 rounded-3xl border transition-all cursor-pointer flex items-center justify-between ${
                  shippingOption === 'standard'
                    ? 'border-amber-500 bg-amber-500/5 shadow-md'
                    : 'border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 flex-shrink-0">
                    <Truck className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 text-xs">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      Complimentary White Glove Courier
                    </h3>
                    <p className="text-slate-400">
                      Dispatched via bonded ground courier with end-to-end GPS telemetry.
                    </p>
                    <span className="text-[11px] text-amber-500 font-mono">
                      Estimated Arrival: 3 - 5 business days
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold font-mono text-emerald-500">FREE</span>
                </div>
              </div>

              {/* Option B: Express Air */}
              <div
                onClick={() => setShippingOption('express')}
                className={`p-6 rounded-3xl border transition-all cursor-pointer flex items-center justify-between ${
                  shippingOption === 'express'
                    ? 'border-amber-500 bg-amber-500/5 shadow-md'
                    : 'border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 flex-shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 text-xs">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      Air Charter Dedicated Priority
                    </h3>
                    <p className="text-slate-400">
                      Direct chartered air courier with diplomatic security seal and signature
                      handover.
                    </p>
                    <span className="text-[11px] text-amber-500 font-mono">
                      Estimated Arrival: Next Day (24-48 Hours)
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                    $150.00
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Rail Selector */}
            <div className="pt-6 border-t border-slate-200 dark:border-white/10 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Preferred Settlement Rail
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select how you would like to complete payment for this consignment.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-4 rounded-2xl border flex flex-col items-center text-center gap-2 transition ${
                    paymentMethod === 'card'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-white/10 text-slate-400 hover:border-slate-400'
                  }`}
                >
                  <CreditCard className="w-5 h-5" />
                  <span className="font-semibold">Razorpay / Cards</span>
                  <span className="text-[10px] text-slate-400">Card, UPI, NetBanking</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-2xl border flex flex-col items-center text-center gap-2 transition ${
                    paymentMethod === 'cod'
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-white/10 text-slate-400 hover:border-slate-400'
                  }`}
                >
                  <Banknote className="w-5 h-5 text-emerald-500" />
                  <span className="font-semibold text-slate-900 dark:text-white">Cash on Delivery</span>
                  <span className="text-[10px] text-emerald-500 font-mono font-bold">Zero upfront pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('wire')}
                  className={`p-4 rounded-2xl border flex flex-col items-center text-center gap-2 transition ${
                    paymentMethod === 'wire'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-white/10 text-slate-400 hover:border-slate-400'
                  }`}
                >
                  <DollarSign className="w-5 h-5" />
                  <span className="font-semibold">Private Wire</span>
                  <span className="text-[10px] text-slate-400">SWIFT / Bank transfer</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('crypto')}
                  className={`p-4 rounded-2xl border flex flex-col items-center text-center gap-2 transition ${
                    paymentMethod === 'crypto'
                      ? 'border-amber-500 bg-amber-500/10 text-amber-500 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-white/10 text-slate-400 hover:border-slate-400'
                  }`}
                >
                  <Cpu className="w-5 h-5" />
                  <span className="font-semibold">Encrypted Ledger</span>
                  <span className="text-[10px] text-slate-400">USDC / Web3 Hardware</span>
                </button>
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <Button
                variant="outline"
                size="lg"
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                onClick={() => setStep(1)}
              >
                Back to Address
              </Button>
              <Button
                variant="gold"
                size="lg"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                onClick={proceedToStep3}
                disabled={validating}
              >
                {validating ? 'Validating Stock & Tariffs...' : 'Proceed to Authoritative Review'}
              </Button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <SummaryWidget summary={displaySummary} shippingFee={shippingFee} />
          </div>
        </div>
      )}

      {/* STEP 3: ORDER REVIEW */}
      {step === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            <div className="border-b border-slate-200 dark:border-white/10 pb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  3. Consignment Review & Vault Stock Verification
                </h2>
                <p className="text-xs text-emerald-500 flex items-center gap-1 mt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> All artifacts and pricing authoritatively
                  verified by backend
                </p>
              </div>
            </div>

            {/* Destination & Protocol Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-3xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 text-xs space-y-1">
                <span className="font-mono uppercase tracking-wider text-amber-500 font-bold text-[10px]">
                  Consignee & Destination
                </span>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {selectedAddress?.fullName}
                </p>
                <p className="text-slate-400">
                  {selectedAddress?.streetAddress}{' '}
                  {selectedAddress?.aptSuite && `, ${selectedAddress?.aptSuite}`}
                </p>
                <p className="text-slate-400">
                  {selectedAddress?.city}, {selectedAddress?.state} {selectedAddress?.postalCode}
                </p>
              </div>

              <div className="p-5 rounded-3xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 text-xs space-y-1">
                <span className="font-mono uppercase tracking-wider text-amber-500 font-bold text-[10px]">
                  Courier & Settlement Rail
                </span>
                <p className="font-bold text-slate-900 dark:text-white text-sm capitalize">
                  {shippingOption === 'express'
                    ? 'Air Charter Priority ($150)'
                    : 'Complimentary White Glove ($0)'}
                </p>
                <p className="text-slate-400">
                  Settlement Rail: {paymentMethod === 'cod' ? 'Cash on Delivery (Pay on Arrival)' : `${paymentMethod.toUpperCase()} (Razorpay)`}
                </p>
                <p className="text-emerald-500 font-mono text-[11px]">
                  Inventory Locked & Insured
                </p>
              </div>
            </div>

            {/* Itemized Verified Artifacts */}
            <div className="space-y-3">
              <h3 className="text-sm font-mono uppercase tracking-wider text-slate-400">
                Verified Vault Pieces ({displaySummary?.items.length})
              </h3>
              {displaySummary?.items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover bg-slate-800"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">{item.name}</h4>
                      {item.selectedColor && (
                        <p className="text-slate-400 text-[11px]">Finish: {item.selectedColor}</p>
                      )}
                      <p className="text-emerald-500 font-mono text-[10px]">
                        &bull; Allocated from {item.stockAvailable} in vault
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[11px] block">Qty: {item.quantity}</span>
                    <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                      ${item.subtotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {validationError && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="flex justify-between pt-4">
              <Button
                variant="outline"
                size="lg"
                leftIcon={<ArrowLeft className="w-4 h-4" />}
                onClick={() => setStep(2)}
              >
                Back to Courier
              </Button>
              <Button
                variant="gold"
                size="lg"
                rightIcon={<Lock className="w-4 h-4" />}
                onClick={proceedToStep4}
                disabled={preparing}
              >
                {preparing ? 'Securing Authorization...' : 'Confirm & Proceed to Payment'}
              </Button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <SummaryWidget summary={displaySummary} shippingFee={shippingFee} />
          </div>
        </div>
      )}

      {/* STEP 4: PAYMENT PREPARATION & SETTLEMENT VIA RAZORPAY */}
      {step === 4 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="py-8 max-w-2xl mx-auto space-y-8 text-center"
        >
          {paymentStatus === 'PAID' && confirmedOrder ? (
            /* PAID & CONFIRMED RECEIPT VIEW */
            <div className="space-y-6">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center text-emerald-500 mx-auto shadow-glow-sm">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-mono uppercase tracking-widest text-emerald-500">
                  {confirmedOrder.paymentMethod === 'cod' ? 'Consignment Registered' : 'Settlement Verified & Confirmed'}
                </span>
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {confirmedOrder.paymentMethod === 'cod'
                    ? 'Order Placed (Cash on Delivery)'
                    : 'Thank You for Your Consignment'}
                </h1>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  {confirmedOrder.paymentMethod === 'cod'
                    ? 'Your consignment order is confirmed. Our bonded courier will deliver your items and collect the cash payment upon arrival.'
                    : 'Your payment has been securely confirmed via Razorpay and your vault pieces are now being packed for bonded dispatch.'}
                </p>
              </div>

              <div className="p-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/80 text-left space-y-4 max-w-lg mx-auto">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <span className="text-xs font-mono uppercase text-slate-400">Consignment Ref</span>
                  <span className="font-mono font-bold text-amber-500 text-sm">
                    {confirmedOrder.orderReference}
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Payment Method:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {confirmedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay (Online)'}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Payment Status:</span>
                    <span className={`font-bold uppercase ${confirmedOrder.paymentMethod === 'cod' ? 'text-amber-500' : 'text-emerald-500'}`}>
                      {confirmedOrder.paymentMethod === 'cod' ? 'Pay upon delivery' : 'PAID (Verified)'}
                    </span>
                  </div>
                  {confirmedOrder.razorpayPaymentId && (
                    <div className="flex justify-between text-slate-400">
                      <span>Razorpay Payment ID:</span>
                      <span className="font-mono text-slate-900 dark:text-white">
                        {confirmedOrder.razorpayPaymentId}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-400">
                    <span>Order Status:</span>
                    <span className="font-bold text-amber-500 uppercase">
                      {confirmedOrder.orderStatus}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Destination:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {confirmedOrder.shippingAddress?.fullName} (
                      {confirmedOrder.shippingAddress?.city})
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400 pt-2 border-t border-slate-100 dark:border-white/5 font-bold text-sm">
                    <span className="text-slate-900 dark:text-white">
                      {confirmedOrder.paymentMethod === 'cod' ? 'Total to Pay on Delivery:' : 'Total Settled:'}
                    </span>
                    <span className="font-mono text-amber-500">
                      ${confirmedOrder.total?.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-center gap-4 pt-4 flex-wrap">
                <Link to={`/orders/${encodeURIComponent(confirmedOrder.orderReference)}`}>
                  <Button variant="gold">Track Consignment Telemetry</Button>
                </Link>
                <Link to="/account/orders">
                  <Button variant="outline">View All Consignments</Button>
                </Link>
                <Link to="/">
                  <Button variant="secondary">Return to Atelier</Button>
                </Link>
              </div>
            </div>
          ) : paymentMethod === 'cod' ? (
            /* CASH ON DELIVERY SETTLEMENT VIEW */
            <div className="space-y-6">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500 flex items-center justify-center text-emerald-500 mx-auto shadow-glow-sm">
                <Banknote className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-mono uppercase tracking-widest text-emerald-500">
                  Step 4: Cash on Delivery
                </span>
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Confirm Cash on Delivery
                </h1>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  No online payment is required today. Your order will be packed and dispatched immediately.
                  You will pay the exact total in cash when your white-glove courier delivers the package.
                </p>
              </div>

              {/* Order Details Card */}
              <div className="p-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/80 text-left space-y-4 max-w-lg mx-auto">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase font-mono">
                    Payment: Cash On Delivery
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-400 font-semibold">
                    Pay on Arrival
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Consignee:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {selectedAddress?.fullName}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Destination:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {selectedAddress?.streetAddress}, {selectedAddress?.city}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Courier Protocol:</span>
                    <span className="font-semibold text-slate-900 dark:text-white capitalize">
                      {shippingOption} Courier
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400 pt-2 border-t border-slate-100 dark:border-white/5 font-bold text-sm">
                    <span className="text-slate-900 dark:text-white">Cash Amount Due:</span>
                    <span className="font-mono text-emerald-500 text-lg">
                      ${displaySummary?.total?.toLocaleString()}
                    </span>
                  </div>
                </div>

                {paymentError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{paymentError}</span>
                  </div>
                )}

                <div className="pt-2 space-y-3">
                  <Button
                    variant="gold"
                    size="lg"
                    className="w-full"
                    rightIcon={
                      placingCod ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )
                    }
                    onClick={handleConfirmCodOrder}
                    disabled={placingCod}
                  >
                    {placingCod
                      ? 'Confirming Order...'
                      : `Place Order with Cash on Delivery ($${displaySummary?.total?.toLocaleString()})`}
                  </Button>

                  <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Cash collected upon signature and physical receipt handover</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => setStep(3)}
                >
                  Return to Review
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPaymentMethod('card')}
                >
                  Pay Online Instead
                </Button>
              </div>
            </div>
          ) : (
            /* PRE-SETTLEMENT RAZORPAY CHECKOUT TRIGGER VIEW */
            <div className="space-y-6">
              <div className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-500 flex items-center justify-center text-amber-500 mx-auto shadow-glow-sm">
                <Lock className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
                  Step 4: Secure Payment Gateway
                </span>
                <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Proceed to Razorpay Settlement
                </h1>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Your order is prepared and inventory frozen. Click below to complete settlement
                  via Razorpay in Test Mode.
                </p>
              </div>

              {/* Order Reference Box */}
              {preparedOrder && (
                <div className="inline-flex items-center gap-4 px-4 py-2 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                  <div>
                    <span className="text-xs text-slate-400 font-mono">Consignment Ref: </span>
                    <span className="text-sm font-bold font-mono text-amber-500">
                      {preparedOrder.orderReference}
                    </span>
                  </div>
                  {razorpayOrder && (
                    <div className="border-l border-slate-200 dark:border-white/10 pl-3">
                      <span className="text-xs text-slate-400 font-mono">Order ID: </span>
                      <span className="text-xs font-bold font-mono text-slate-300">
                        {razorpayOrder.orderId}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Razorpay Banner & CTA */}
              <div className="p-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/80 text-left space-y-4 max-w-lg mx-auto">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase font-mono">
                    Gateway: Razorpay (Test Mode)
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-400 font-semibold">
                    HMAC Verified
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Consignee:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {selectedAddress?.fullName}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Courier Protocol:</span>
                    <span className="font-semibold text-slate-900 dark:text-white capitalize">
                      {shippingOption} Courier
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400 pt-2 border-t border-slate-100 dark:border-white/5 font-bold text-sm">
                    <span className="text-slate-900 dark:text-white">Final Authoritative Total:</span>
                    <span className="font-mono text-amber-500 text-lg">
                      ${displaySummary?.total?.toLocaleString()}
                    </span>
                  </div>
                </div>

                {paymentError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 space-y-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <span>{paymentError}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleSimulateSandboxPayment}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 text-xs transition"
                      >
                        Authorize via Sandbox Simulator
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cod')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold hover:bg-emerald-500/30 text-xs transition"
                      >
                        Switch to Cash on Delivery
                      </button>
                    </div>
                  </div>
                )}

                {paymentStatus === 'CANCELLED' && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>Checkout modal dismissed. You can re-open checkout at any time.</span>
                  </div>
                )}

                <div className="pt-2 space-y-3">
                  <Button
                    variant="gold"
                    size="lg"
                    className="w-full"
                    rightIcon={
                      paymentStatus === 'PROCESSING' ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <CreditCard className="w-4 h-4" />
                      )
                    }
                    onClick={handleInitiateRazorpayPayment}
                    disabled={paymentStatus === 'PROCESSING'}
                  >
                    {paymentStatus === 'PROCESSING'
                      ? 'Connecting to Gateway...'
                      : `Pay $${displaySummary?.total?.toLocaleString()} with Razorpay`}
                  </Button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className="text-emerald-500 hover:underline font-mono text-[11px]"
                    >
                      Or switch to Cash on Delivery &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!razorpayOrder) {
                          handleInitiateRazorpayPayment();
                        } else {
                          setIsSimulatingSandbox(true);
                        }
                      }}
                      className="text-slate-400 hover:text-white font-mono text-[11px]"
                    >
                      Test Mode Sandbox
                    </button>
                  </div>

                  <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
                    <span>256-bit encrypted checkout with server-side signature verification</span>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => setStep(3)}
                >
                  Return to Review
                </Button>
              </div>
            </div>
          )}

          {/* Sandbox Simulator Modal */}
          {isSimulatingSandbox && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 max-w-md w-full text-left space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-amber-500" />
                    <span className="font-bold text-white text-sm uppercase tracking-wide">
                      Razorpay Test Sandbox Simulator
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-400 font-semibold">
                    Simulated Mode
                  </span>
                </div>

                <p className="text-xs text-slate-300">
                  You are testing in developer sandbox mode. You can instantly simulate an authorized Razorpay transaction or switch to Cash on Delivery.
                </p>

                <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Order Ref:</span>
                    <span className="text-amber-400 font-bold">{razorpayOrder?.orderReference || preparedOrder?.orderReference}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Amount:</span>
                    <span className="text-white font-bold">${displaySummary?.total?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Test Gateway:</span>
                    <span className="text-emerald-400">Mock Card / UPI (Auto-Approve)</span>
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <Button
                    variant="gold"
                    size="md"
                    className="w-full"
                    onClick={handleSimulateSandboxPayment}
                  >
                    Authorize Test Payment (Instant Success)
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    className="w-full"
                    onClick={() => {
                      setIsSimulatingSandbox(false);
                      setPaymentMethod('cod');
                    }}
                  >
                    Switch to Cash on Delivery
                  </Button>
                  <button
                    type="button"
                    onClick={() => setIsSimulatingSandbox(false)}
                    className="w-full text-center text-xs text-slate-400 hover:text-white py-1 transition"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

// Sub-component for Order Summary Widget
const SummaryWidget: React.FC<{
  summary: CartSummaryResponse | null | undefined;
  shippingFee: number;
}> = ({ summary, shippingFee }) => {
  const subtotal = summary?.subtotal || 0;
  const discount = summary?.discount || 0;
  const tax = summary?.tax || 0;
  const total = subtotal - discount + tax + shippingFee;

  return (
    <div className="p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-obsidian-900/60 backdrop-blur-md space-y-6 sticky top-28">
      <h3 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-white/10 pb-4">
        Consignment Overview
      </h3>

      <div className="space-y-3 text-xs">
        <div className="flex justify-between text-slate-500 dark:text-slate-400">
          <span>Vault Subtotal ({summary?.itemCount || 0} items)</span>
          <span className="font-mono text-slate-900 dark:text-white font-semibold">
            ${subtotal.toLocaleString()}
          </span>
        </div>

        {discount > 0 && (
          <div className="flex justify-between text-amber-500 font-semibold">
            <span>Privilege Voucher ({summary?.voucherCode})</span>
            <span className="font-mono">-${discount.toLocaleString()}</span>
          </div>
        )}

        <div className="flex justify-between text-slate-500 dark:text-slate-400">
          <span>Import Duty & VAT (8%)</span>
          <span className="font-mono text-slate-900 dark:text-white font-semibold">
            ${tax.toLocaleString()}
          </span>
        </div>

        <div className="flex justify-between text-slate-500 dark:text-slate-400">
          <span>Courier Tariff</span>
          <span className="font-mono text-emerald-500 font-semibold">
            {shippingFee === 0 ? 'Complimentary' : `$${shippingFee}`}
          </span>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex justify-between items-baseline">
          <div>
            <span className="text-sm font-bold text-slate-900 dark:text-white block">
              Authoritative Total
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Locked by backend</span>
          </div>
          <span className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
            ${total.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-400">
        <ShieldCheck className="w-4 h-4 text-amber-500 flex-shrink-0" />
        <span>Vault inventory locked with atomic stock validation.</span>
      </div>
    </div>
  );
};
