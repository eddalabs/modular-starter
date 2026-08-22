export type TxErrorKind =
  | 'user-rejected'
  | 'proof-server'
  | 'insufficient-funds'
  | 'insufficient-dust'
  | 'network'
  | 'unknown';

export interface ClassifiedTxError {
  kind: TxErrorKind;
  message: string;
  retryable: boolean;
  /** The raw error message, for diagnostics (shown in the console and as a detail line). */
  detail: string;
}

/**
 * Maps a thrown transaction error to a user-facing message by pattern-matching
 * the raw message. Preflight validation errors thrown by page handlers are
 * already user-facing, so 'unknown' passes the original message through.
 */
export function classifyTxError(e: unknown): ClassifiedTxError {
  const raw = e instanceof Error ? e.message : String(e ?? 'Unknown error');
  const lower = raw.toLowerCase();

  if (
    lower.includes('rejected') ||
    lower.includes('declined') ||
    lower.includes('denied') ||
    lower.includes('cancelled by user') ||
    lower.includes('canceled by user') ||
    lower.includes('user abort')
  ) {
    return {
      kind: 'user-rejected',
      message: 'You declined the transaction in your wallet. No changes were made.',
      retryable: true,
      detail: raw,
    };
  }

  if (
    lower.includes('proof server') ||
    lower.includes('prover') ||
    lower.includes('proving') ||
    lower.includes('6300')
  ) {
    return {
      kind: 'proof-server',
      message:
        'The proof server could not be reached or failed to prove the transaction. Make sure it is running, then try again.',
      retryable: true,
      detail: raw,
    };
  }

  // Fee (DUST) balancing failed. The wallet SDK balances shielded tokens first and
  // commits those coins as spent in its local state, *then* balances DUST — so
  // when DUST is short the token balance shown by the wallet drops even though
  // nothing was submitted. The dust/unshielded balancers report
  // "Insufficient Funds: could not balance <token>", the shielded balancer just
  // "Insufficient funds".
  if (
    lower.includes('could not balance') ||
    lower.includes('dust')
  ) {
    return {
      kind: 'insufficient-dust',
      message:
        'Your wallet does not have enough DUST to pay the transaction fee, so nothing was submitted. DUST is generated over time by registered NIGHT — wait a moment and retry. Your token balance may look lower until the wallet re-syncs.',
      retryable: true,
      detail: raw,
    };
  }

  if (
    lower.includes('insufficient') ||
    lower.includes('not enough') ||
    lower.includes('balance too low') ||
    lower.includes('unable to balance')
  ) {
    return {
      kind: 'insufficient-funds',
      message:
        'Your wallet could not fund this transaction, so nothing was submitted. Check your token and DUST balances, then try again.',
      retryable: false,
      detail: raw,
    };
  }

  if (
    lower.includes('fetch') ||
    lower.includes('network') ||
    lower.includes('websocket') ||
    lower.includes('timeout') ||
    lower.includes('econnrefused')
  ) {
    return {
      kind: 'network',
      message: 'A network request failed. Check your connection and the local stack, then try again.',
      retryable: true,
      detail: raw,
    };
  }

  return { kind: 'unknown', message: raw, retryable: true, detail: raw };
}
