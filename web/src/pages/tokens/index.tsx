import { Loading } from "@/components/loading";
import { useEffect, useState } from "react";
import {
  Coins,
  Flame,
  Hash,
  Tag,
  Palette,
  MapPin,
  Shield,
  Pencil,
  Send,
  Clock,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useContractSubscription } from "@/modules/midnight/modular-sdk/hooks/use-contract-subscription";
import { useTransactionProgress, type TransactionStage } from "@/modules/midnight/modular-sdk/hooks/use-transaction-progress";
import type { MintedCoin } from "@/modules/midnight/modular-sdk/api/common-types";

const stageConfig: { stage: TransactionStage; icon: typeof Shield; label: string }[] = [
  { stage: "proving", icon: Shield, label: "Prove" },
  { stage: "signing", icon: Pencil, label: "Sign" },
  { stage: "submitting", icon: Send, label: "Submit" },
  { stage: "finalizing", icon: Clock, label: "Confirm" },
];

const stageOrder: Record<string, number> = {
  proving: 0, signing: 1, submitting: 2, finalizing: 3,
};

function getStageIndex(stage: TransactionStage): number {
  return stageOrder[stage] ?? -1;
}

/** Converts a whole-token input to base units using the on-ledger decimals. */
function toBaseUnits(whole: string, decimals: bigint): bigint | null {
  if (!/^\d+$/.test(whole)) return null;
  const amount = BigInt(whole) * 10n ** decimals;
  if (amount <= 0n || amount > 2n ** 64n - 1n) return null; // mint amounts are Uint<64>
  return amount;
}

export const Tokens = () => {
  const { deployedContractAPI, derivedState, providers } = useContractSubscription();
  const { progress, setStage, setStageFromFlowMessage, startTracking, reset: resetProgress } =
    useTransactionProgress();
  const [appLoading, setAppLoading] = useState(true);
  const [txError, setTxError] = useState<string | null>(null);
  const [mintAmount, setMintAmount] = useState("100");
  const [burnAmount, setBurnAmount] = useState("100");
  const [mintedCoins, setMintedCoins] = useState<MintedCoin[]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (derivedState?.tokenName !== undefined && derivedState.tokenName !== "") {
      setAppLoading(false);
    }
  }, [derivedState?.tokenName]);

  useEffect(() => {
    setStageFromFlowMessage(providers?.flowMessage);
  }, [providers?.flowMessage, setStageFromFlowMessage]);

  useEffect(() => {
    if (deployedContractAPI) {
      setMintedCoins(deployedContractAPI.getMintedCoins());
    }
  }, [deployedContractAPI, progress.stage]);

  const decimals = derivedState?.tokenDecimals ?? 6n;
  const symbol = derivedState?.tokenSymbol || "EDDA";

  const runTx = async (kind: "mint" | "burn", whole: string) => {
    if (!deployedContractAPI) return;
    const amount = toBaseUnits(whole, decimals);
    if (amount === null) {
      setTxError("Enter a positive whole-token amount within range.");
      return;
    }
    setTxError(null);
    startTracking();
    try {
      if (kind === "mint") {
        await deployedContractAPI.mint(amount);
      } else {
        await deployedContractAPI.burn(amount);
      }
      setStage("confirmed");
    } catch (e: unknown) {
      console.error(`${kind} failed:`, e);
      setTxError(
        kind === "burn"
          ? "Transaction failed. Make sure your wallet holds enough EDDA to burn."
          : "Transaction failed. Please try again.",
      );
      resetProgress();
    }
  };

  const copyCoin = async (coin: MintedCoin, idx: number) => {
    await navigator.clipboard.writeText(JSON.stringify(coin, null, 2));
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1200);
  };

  const stats = [
    { label: "Name", value: derivedState?.tokenName || "—", icon: Tag },
    { label: "Symbol", value: symbol, icon: Coins },
    { label: "Decimals", value: decimals.toString(), icon: Hash },
    {
      label: "Token Color",
      value: deployedContractAPI?.tokenColor || "Not connected",
      icon: Palette,
      mono: true,
      truncate: true,
    },
    {
      label: "Contract Address",
      value: deployedContractAPI?.deployedContractAddress || "Not connected",
      icon: MapPin,
      mono: true,
      truncate: true,
    },
  ];

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {appLoading && <Loading />}
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground mb-1">
            Tokens
          </h1>
          <p className="text-muted-foreground">
            Mint and burn {symbol}, the shielded token module of the deployed modular contract
          </p>
        </div>

        {/* Actions */}
        <Card className="mb-6 border-border/60">
          <CardHeader>
            <CardTitle className="text-base">Actions</CardTitle>
            <CardDescription>
              Mint {symbol} to your wallet, or burn {symbol} your wallet holds.
              Mint and burn are open to anyone — this is a starter template, not
              a production token.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  value={mintAmount}
                  onChange={(e) => setMintAmount(e.target.value)}
                  disabled={progress.isActive && progress.stage !== "confirmed"}
                  className="w-full sm:w-40 rounded-md border border-border/60 bg-background px-3 py-2 text-sm"
                  aria-label={`Amount of ${symbol} to mint`}
                />
                <Button
                  onClick={() => runTx("mint", mintAmount)}
                  disabled={!deployedContractAPI || (progress.isActive && progress.stage !== "confirmed")}
                  variant="outline"
                  className="gap-2"
                >
                  <Coins className="h-4 w-4" />
                  Mint {symbol}
                </Button>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  value={burnAmount}
                  onChange={(e) => setBurnAmount(e.target.value)}
                  disabled={progress.isActive && progress.stage !== "confirmed"}
                  className="w-full sm:w-40 rounded-md border border-border/60 bg-background px-3 py-2 text-sm"
                  aria-label={`Amount of ${symbol} to burn`}
                />
                <Button
                  onClick={() => runTx("burn", burnAmount)}
                  disabled={!deployedContractAPI || (progress.isActive && progress.stage !== "confirmed")}
                  variant="outline"
                  className="gap-2"
                >
                  <Flame className="h-4 w-4" />
                  Burn {symbol}
                </Button>
              </div>
            </div>

            {txError && (
              <div className="mt-4 flex items-start gap-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                <p className="text-sm text-red-600 dark:text-red-400">{txError}</p>
              </div>
            )}

            {progress.isActive && (
              <div className="mt-4 space-y-4">
                {/* Stage indicators */}
                <div className="grid grid-cols-4 gap-2">
                  {stageConfig.map((cfg) => {
                    const currentIdx = getStageIndex(progress.stage);
                    const cfgIdx = getStageIndex(cfg.stage);
                    const isCompleted = progress.stage === 'confirmed' || currentIdx > cfgIdx;
                    const isCurrent = currentIdx === cfgIdx && progress.stage !== 'confirmed';
                    const Icon = cfg.icon;

                    return (
                      <div
                        key={cfg.stage}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                          isCompleted
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : isCurrent
                              ? 'border-blue-500/30 bg-blue-500/5'
                              : 'border-border/40 bg-muted/30'
                        }`}
                      >
                        <div className="relative">
                          {isCompleted ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : isCurrent ? (
                            <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
                          ) : (
                            <Icon className="h-5 w-5 text-muted-foreground/40" />
                          )}
                        </div>
                        <span className={`text-xs font-medium ${
                          isCompleted
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isCurrent
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-muted-foreground/50'
                        }`}>
                          {cfg.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Progress bar */}
                <div className="w-full bg-muted/50 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out bg-blue-500"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>

                {/* Status message */}
                <p className="text-sm text-muted-foreground text-center">{progress.message}</p>

                {/* Warning */}
                {progress.stage !== 'confirmed' && (
                  <div className="flex items-center justify-center gap-2 p-2 bg-amber-500/5 border border-amber-500/10 rounded-lg">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                    <span className="text-xs text-amber-600 dark:text-amber-400">Do not close this window while the transaction is in progress</span>
                  </div>
                )}

                {/* Confirmed banner */}
                {progress.stage === 'confirmed' && (
                  <div className="flex items-center justify-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Transaction confirmed!</span>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label} className="border-border/60">
                <CardContent className="pt-5 pb-5">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center h-8 w-8 rounded-md bg-muted shrink-0">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground mb-1">{stat.label}</p>
                      <p className={`text-lg font-semibold ${stat.mono ? 'font-mono text-sm' : ''} ${stat.truncate ? 'truncate' : ''}`}>
                        {stat.value}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Minted coins registry */}
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-base">Minted coins (local record)</CardTitle>
            <CardDescription>
              Coins minted from this browser. The coin info returned by a mint
              is its only copy — it is kept here (localStorage) as an
              out-of-band record.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mintedCoins.length === 0 ? (
              <p className="text-sm text-muted-foreground">No coins minted from this browser yet.</p>
            ) : (
              <ul className="space-y-2">
                {mintedCoins.map((coin, idx) => (
                  <li
                    key={`${coin.txHash}-${idx}`}
                    className="flex items-center justify-between gap-3 p-2 rounded-lg border border-border/40"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        {(BigInt(coin.value) / 10n ** decimals).toString()} {symbol}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono truncate">
                        tx {coin.txHash} · {new Date(coin.mintedAt).toLocaleString()}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" className="gap-1 shrink-0" onClick={() => copyCoin(coin, idx)}>
                      {copiedIdx === idx ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedIdx === idx ? "Copied" : "Copy JSON"}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
