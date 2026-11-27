import { isApiError } from '@/shared/api/http'

const MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Entre na sua conta para continuar.',
  SESSION_EXPIRED: 'Sua sessão expirou. Entre novamente.',
  INVALID_CREDENTIALS: 'E-mail ou senha inválidos.',
  VALIDATION_ERROR: 'Confira os campos e tente novamente.',
  NOT_FOUND: 'Não encontramos o que você procura.',
  EMAIL_TAKEN: 'Este e-mail já está cadastrado.',
  HANDLE_TAKEN: 'Este nome de usuário já está em uso.',
  ALREADY_FAVORITED: 'Este NFT já está nos seus favoritos.',
  ALREADY_IN_CART: 'Este NFT já está no seu carrinho.',
  NFT_UNAVAILABLE: 'Este NFT não está mais disponível.',
  COUPON_INVALID: 'Cupom inválido.',
  COUPON_EXPIRED: 'Este cupom expirou.',
  CART_EMPTY: 'Seu carrinho está vazio.',
  QUOTE_EXPIRED: 'A cotação expirou. Geramos uma nova para você.',
  PRICE_CHANGED: 'Os preços mudaram desde a cotação. Revise e confirme novamente.',
  INSUFFICIENT_FUNDS: 'Saldo insuficiente na carteira selecionada.',
  PAYMENT_FAILED: 'O pagamento foi recusado pela rede. Tente novamente mais tarde.',
  WALLET_DUPLICATE: 'Esta carteira já está conectada.',
  VERSION_CONFLICT: 'Seus dados foram alterados em outro lugar. Recarregue e tente novamente.',
  RATE_LIMITED: 'Muitas tentativas. Aguarde um instante.',
  INTERNAL_ERROR: 'Algo deu errado do nosso lado. Tente novamente.',
  NETWORK_ERROR: 'Sem conexão com o servidor. Verifique sua internet.',
}

export function errorMessage(error: unknown, fallback = 'Algo deu errado. Tente novamente.'): string {
  if (isApiError(error)) return MESSAGES[error.code] ?? (error.message || fallback)
  if (error instanceof Error && error.message) return error.message
  return fallback
}

export function fieldErrorsOf(error: unknown): Record<string, string> {
  if (!isApiError(error) || !error.fieldErrors) return {}
  const out: Record<string, string> = {}
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const first = messages[0]
    if (first) out[key] = first
  }
  return out
}
