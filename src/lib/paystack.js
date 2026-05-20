const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY

export const loadPaystack = () => new Promise((resolve) => {
  if (window.PaystackPop) { resolve(window.PaystackPop); return }
  const script = document.createElement('script')
  script.src = 'https://js.paystack.co/v1/inline.js'
  script.onload = () => resolve(window.PaystackPop)
  document.head.appendChild(script)
})

export const generateRef = () => `BSF-${Date.now()}-${Math.random().toString(36).substr(2,8).toUpperCase()}`

export const initiatePayment = async ({ email, amount, metadata = {}, onSuccess, onClose }) => {
  const PaystackPop = await loadPaystack()
  const reference = generateRef()
  return new Promise((resolve, reject) => {
    const handler = PaystackPop.setup({
      key: PAYSTACK_PUBLIC_KEY,
      email, amount: Math.round(amount * 100),
      currency: 'NGN', ref: reference,
      metadata: { custom_fields: Object.entries(metadata).map(([k,v]) => ({ display_name:k, variable_name:k, value:v })) },
      callback: (response) => { resolve({ reference: response.reference, status: 'success' }); onSuccess?.(response) },
      onClose: () => { reject(new Error('Payment cancelled')); onClose?.() },
    })
    handler.openIframe()
  })
}

export const formatAmount = (amount, currency = 'NGN') =>
  new Intl.NumberFormat('en-NG', { style:'currency', currency, minimumFractionDigits:0 }).format(amount || 0)
