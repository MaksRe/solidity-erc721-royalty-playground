"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract
} from "wagmi";
import { formatEther, isAddress, parseEther, zeroAddress } from "viem";
import { royaltyNftAbi } from "@/lib/erc721Abi";
import { chains } from "@/config/wagmi";

type Language = "en" | "ru";
type ActionKind = "mint" | "transfer" | "approve" | "setApprovalForAll" | "burn";

const DEFAULT_CONTRACT = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ?? "";
const DEFAULT_CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? 31337);

const ACTION_META: Record<
  Language,
  Record<ActionKind, { title: string; description: string; button: string }>
> = {
  en: {
    mint: {
      title: "Mint",
      description: "Mint a new NFT to any address (free mint).",
      button: "Mint NFT"
    },
    transfer: {
      title: "Transfer",
      description: "Transfer an NFT you own to another address.",
      button: "Transfer NFT"
    },
    approve: {
      title: "Approve",
      description: "Approve a spender to move one specific NFT.",
      button: "Approve spender"
    },
    setApprovalForAll: {
      title: "Set Approval For All",
      description: "Allow an operator to manage all your NFTs.",
      button: "Update operator"
    },
    burn: {
      title: "Burn",
      description: "Destroy an NFT you own or are approved for.",
      button: "Burn NFT"
    }
  },
  ru: {
    mint: {
      title: "Mint",
      description: "Создайте новый NFT и отправьте на указанный адрес.",
      button: "Создать NFT"
    },
    transfer: {
      title: "Перевод",
      description: "Передайте принадлежащий вам NFT другому адресу.",
      button: "Передать NFT"
    },
    approve: {
      title: "Одобрение",
      description: "Разрешите spender управлять одним конкретным NFT.",
      button: "Одобрить spender"
    },
    setApprovalForAll: {
      title: "Разрешение для всех",
      description: "Разрешите оператору управлять всеми вашими NFT.",
      button: "Обновить оператора"
    },
    burn: {
      title: "Burn",
      description: "Сожгите NFT, которым владеете или на который есть доступ.",
      button: "Сжечь NFT"
    }
  }
};

const COPY: Record<
  Language,
  {
    eyebrow: string;
    title: string;
    lead: string;
    languageLabel: string;
    walletLabel: (label: string) => string;
    connect: (name: string) => string;
    disconnect: string;
    loadingWallet: string;
    noInjected: string;
    connectFailed: (message: string) => string;
    contractSnapshot: string;
    activeContract: string;
    overrideAddress: string;
    supportedNetworks: string;
    defaultChainId: string;
    collectionOverview: string;
    walletSnapshot: string;
    tokenInspector: string;
    royaltyPanel: string;
    actions: string;
    actionLabel: string;
    tokenIdLabel: string;
    toLabel: string;
    spenderLabel: string;
    operatorLabel: string;
    approveAllLabel: string;
    salePriceLabel: string;
    receiverLabel: string;
    royaltyAmountLabel: string;
    token: string;
    symbol: string;
    baseURI: string;
    totalMinted: string;
    maxSupply: string;
    owner: string;
    wallet: string;
    balance: string;
    approved: string;
    tokenOwner: string;
    tokenURI: string;
    processing: string;
    provideContract: string;
    pendingTx: string;
    confirmedTx: string;
    notConnected: string;
    notSet: string;
    na: string;
    errorNoContract: string;
    errorNoWallet: string;
    errorTokenId: string;
    errorAddress: string;
    errorPrice: string;
    errorRequired: string;
    errorTx: string;
  }
> = {
  en: {
    eyebrow: "ERC-721 Royalty Lab",
    title: "A concise ERC-721 collection with built-in royalty support.",
    lead: "Explore minting, approvals, transfers, and ERC-2981 royalties in one place.",
    languageLabel: "Language",
    walletLabel: (label) => `Wallet ${label}`,
    connect: (name) => `Connect ${name}`,
    disconnect: "Disconnect",
    loadingWallet: "Loading wallet…",
    noInjected:
      "No injected wallet detected. Install MetaMask or enable your browser wallet extension.",
    connectFailed: (message) => `Wallet connection failed: ${message}`,
    contractSnapshot: "Contract Snapshot",
    activeContract: "Active contract",
    overrideAddress: "Override address (optional)",
    supportedNetworks: "Supported networks",
    defaultChainId: "Default chain id",
    collectionOverview: "Collection Overview",
    walletSnapshot: "Wallet Snapshot",
    tokenInspector: "Token Inspector",
    royaltyPanel: "Royalty Calculator",
    actions: "Actions",
    actionLabel: "Action",
    tokenIdLabel: "Token ID",
    toLabel: "Recipient",
    spenderLabel: "Spender",
    operatorLabel: "Operator",
    approveAllLabel: "Approve all",
    salePriceLabel: "Sale price (ETH)",
    receiverLabel: "Royalty receiver",
    royaltyAmountLabel: "Royalty amount",
    token: "Token",
    symbol: "Symbol",
    baseURI: "Base URI",
    totalMinted: "Total minted",
    maxSupply: "Max supply",
    owner: "Owner",
    wallet: "Wallet",
    balance: "Balance",
    approved: "Approved",
    tokenOwner: "Token owner",
    tokenURI: "Token URI",
    processing: "Processing…",
    provideContract: "Provide a valid contract address to enable actions.",
    pendingTx: "Pending transaction",
    confirmedTx: "Confirmed transaction",
    notConnected: "Not connected",
    notSet: "Not set",
    na: "N/A",
    errorNoContract: "Set a valid contract address first.",
    errorNoWallet: "Connect your wallet to send transactions.",
    errorTokenId: "Enter a valid token id.",
    errorAddress: "Enter a valid address.",
    errorPrice: "Enter a valid sale price.",
    errorRequired: "Fill in all required fields for this action.",
    errorTx: "Transaction failed. Try again."
  },
  ru: {
    eyebrow: "ERC-721 Royalty Lab",
    title: "Лаконичная коллекция ERC-721 со встроенной поддержкой роялти.",
    lead: "Минт, одобрения, переводы и роялти ERC-2981 — в одном интерфейсе.",
    languageLabel: "Язык",
    walletLabel: (label) => `Кошелек ${label}`,
    connect: (name) => `Подключить ${name}`,
    disconnect: "Отключить",
    loadingWallet: "Загрузка кошелька…",
    noInjected:
      "Injected?кошелек не найден. Установите MetaMask или включите расширение кошелька.",
    connectFailed: (message) => `Не удалось подключить кошелек: ${message}`,
    contractSnapshot: "Сводка контракта",
    activeContract: "Активный контракт",
    overrideAddress: "Переопределить адрес (необязательно)",
    supportedNetworks: "Поддерживаемые сети",
    defaultChainId: "Chain ID по умолчанию",
    collectionOverview: "Обзор коллекции",
    walletSnapshot: "Сводка кошелька",
    tokenInspector: "Инспектор токена",
    royaltyPanel: "Калькулятор роялти",
    actions: "Действия",
    actionLabel: "Действие",
    tokenIdLabel: "Token ID",
    toLabel: "Получатель",
    spenderLabel: "Spender",
    operatorLabel: "Оператор",
    approveAllLabel: "Разрешить все",
    salePriceLabel: "Цена продажи (ETH)",
    receiverLabel: "Получатель роялти",
    royaltyAmountLabel: "Сумма роялти",
    token: "Токен",
    symbol: "Символ",
    baseURI: "Base URI",
    totalMinted: "Всего выпущено",
    maxSupply: "Макс. предложение",
    owner: "Владелец",
    wallet: "Кошелек",
    balance: "Баланс",
    approved: "Одобрен",
    tokenOwner: "Владелец токена",
    tokenURI: "Token URI",
    processing: "В обработке…",
    provideContract: "Укажите корректный адрес контракта, чтобы включить действия.",
    pendingTx: "Ожидается транзакция",
    confirmedTx: "Транзакция подтверждена",
    notConnected: "Не подключен",
    notSet: "Не задан",
    na: "Н/Д",
    errorNoContract: "Сначала укажите корректный адрес контракта.",
    errorNoWallet: "Подключите кошелек, чтобы отправлять транзакции.",
    errorTokenId: "Введите корректный token id.",
    errorAddress: "Введите корректный адрес.",
    errorPrice: "Введите корректную цену продажи.",
    errorRequired: "Заполните все обязательные поля для этого действия.",
    errorTx: "Транзакция не прошла. Попробуйте еще раз."
  }
};

export default function Page() {
  const [language, setLanguage] = useState<Language>("en");
  const [isMounted, setIsMounted] = useState(false);
  const [hasInjectedProvider, setHasInjectedProvider] = useState(true);
  const [addressOverride, setAddressOverride] = useState("");
  const [action, setAction] = useState<ActionKind>("mint");
  const [mintTo, setMintTo] = useState("");
  const [actionTo, setActionTo] = useState("");
  const [actionSpender, setActionSpender] = useState("");
  const [operator, setOperator] = useState("");
  const [approveAll, setApproveAll] = useState(true);
  const [actionTokenId, setActionTokenId] = useState("");
  const [inspectTokenId, setInspectTokenId] = useState("");
  const [royaltyTokenId, setRoyaltyTokenId] = useState("");
  const [royaltyPrice, setRoyaltyPrice] = useState("1");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const [txError, setTxError] = useState<string | null>(null);

  const t = COPY[language];
  const actionMeta = ACTION_META[language];

  const { address, isConnected } = useAccount();
  const {
    connectors,
    connect,
    isPending: isConnecting,
    isError: isConnectError,
    error: connectError
  } = useConnect();
  const { disconnect } = useDisconnect();

  const mountedAddress = isMounted ? address : undefined;
  const mountedIsConnected = isMounted ? isConnected : false;
  const mountedConnectors = isMounted ? connectors : [];

  const contractAddress = useMemo(() => {
    if (isAddress(addressOverride)) return addressOverride;
    if (isAddress(DEFAULT_CONTRACT)) return DEFAULT_CONTRACT;
    return undefined;
  }, [addressOverride]);

  const readEnabled = Boolean(contractAddress) && isMounted;
  const readAddress = contractAddress ?? zeroAddress;

  const { data: nameData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "name",
    query: { enabled: readEnabled }
  });

  const { data: symbolData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "symbol",
    query: { enabled: readEnabled }
  });

  const { data: baseURIData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "baseURI",
    query: { enabled: readEnabled }
  });

  const {
    data: totalSupplyData,
    refetch: refetchTotalSupply
  } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "totalSupply",
    query: { enabled: readEnabled }
  });

  const { data: maxSupplyData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "maxSupply",
    query: { enabled: readEnabled }
  });

  const { data: ownerData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "owner",
    query: { enabled: readEnabled }
  });

  const {
    data: balanceData,
    refetch: refetchBalance
  } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "balanceOf",
    args: [mountedAddress ?? zeroAddress],
    query: { enabled: readEnabled && Boolean(mountedAddress) }
  });

  const parsedInspectTokenId = useMemo(() => {
    if (!inspectTokenId) return null;
    try {
      return BigInt(verifyNumberString(inspectTokenId));
    } catch {
      return null;
    }
  }, [inspectTokenId]);

  const parsedRoyaltyTokenId = useMemo(() => {
    if (!royaltyTokenId) return null;
    try {
      return BigInt(verifyNumberString(royaltyTokenId));
    } catch {
      return null;
    }
  }, [royaltyTokenId]);

  const parsedRoyaltyPrice = useMemo(() => {
    if (!royaltyPrice) return null;
    try {
      return parseEther(royaltyPrice);
    } catch {
      return null;
    }
  }, [royaltyPrice]);

  const { data: tokenOwnerData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "ownerOf",
    args: parsedInspectTokenId ? [parsedInspectTokenId] : undefined,
    query: { enabled: readEnabled && parsedInspectTokenId !== null }
  });

  const { data: tokenURIData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "tokenURI",
    args: parsedInspectTokenId ? [parsedInspectTokenId] : undefined,
    query: { enabled: readEnabled && parsedInspectTokenId !== null }
  });

  const { data: approvedData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "getApproved",
    args: parsedInspectTokenId ? [parsedInspectTokenId] : undefined,
    query: { enabled: readEnabled && parsedInspectTokenId !== null }
  });

  const { data: royaltyData } = useReadContract({
    address: readAddress,
    abi: royaltyNftAbi,
    functionName: "royaltyInfo",
    args:
      parsedRoyaltyTokenId !== null && parsedRoyaltyPrice !== null
        ? [parsedRoyaltyTokenId, parsedRoyaltyPrice]
        : undefined,
    query: { enabled: readEnabled && parsedRoyaltyTokenId !== null && parsedRoyaltyPrice !== null }
  });

  const { mutateAsync, isPending: isWriting } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash: txHash,
      query: { enabled: Boolean(txHash) }
    });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      const browserLanguage = navigator.language.toLowerCase();
      if (browserLanguage.startsWith("ru")) {
        setLanguage("ru");
      }
    }
  }, []);

  useEffect(() => {
    const hasProvider =
      typeof window !== "undefined" &&
      typeof (window as Window & { ethereum?: unknown }).ethereum !== "undefined";
    setHasInjectedProvider(hasProvider);
  }, []);

  useEffect(() => {
    if (isConfirmed) {
      refetchTotalSupply();
      refetchBalance();
    }
  }, [isConfirmed, refetchTotalSupply, refetchBalance]);

  useEffect(() => {
    setTxError(null);
  }, [language]);

  const connectErrorMessage =
    isConnectError && connectError ? t.connectFailed(connectError.message) : null;

  const tokenName = typeof nameData === "string" ? nameData : "ERC-721";
  const tokenSymbol = typeof symbolData === "string" ? symbolData : "NFT";
  const baseURI = typeof baseURIData === "string" ? baseURIData : t.na;
  const totalSupply = typeof totalSupplyData === "bigint" ? totalSupplyData : null;
  const maxSupply = typeof maxSupplyData === "bigint" ? maxSupplyData : null;
  const balance = typeof balanceData === "bigint" ? balanceData : null;

  const walletLabel = mountedAddress
    ? `${mountedAddress.slice(0, 6)}...${mountedAddress.slice(-4)}`
    : t.notConnected;

  const contractLabel = contractAddress
    ? `${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}`
    : t.notSet;

  const chainLabels = chains.map((chain) => `${chain.name} (${chain.id})`);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setTxError(null);

    if (!contractAddress) {
      setTxError(t.errorNoContract);
      return;
    }

    if (!isConnected) {
      setTxError(t.errorNoWallet);
      return;
    }

    try {
      const toAddress = isAddress(actionTo) ? actionTo : undefined;
      const spenderAddress = isAddress(actionSpender) ? actionSpender : undefined;
      const operatorAddress = isAddress(operator) ? operator : undefined;
      const mintToAddress = isAddress(mintTo) ? mintTo : address;

      const tokenId = (() => {
        if (!actionTokenId) return null;
        try {
          return BigInt(verifyNumberString(actionTokenId));
        } catch {
          return null;
        }
      })();

      const config = (() => {
        switch (action) {
          case "mint":
            if (!mintToAddress) return null;
            return { functionName: "mint", args: [mintToAddress] as const };
          case "transfer":
            if (!toAddress || tokenId === null || !address) return null;
            return {
              functionName: "transferFrom",
              args: [address, toAddress, tokenId] as const
            };
          case "approve":
            if (!spenderAddress || tokenId === null) return null;
            return {
              functionName: "approve",
              args: [spenderAddress, tokenId] as const
            };
          case "setApprovalForAll":
            if (!operatorAddress) return null;
            return {
              functionName: "setApprovalForAll",
              args: [operatorAddress, approveAll] as const
            };
          case "burn":
            if (tokenId === null) return null;
            return { functionName: "burn", args: [tokenId] as const };
        }
      })();

      if (!config) {
        setTxError(t.errorRequired);
        return;
      }

      const hash = await mutateAsync({
        address: contractAddress,
        abi: royaltyNftAbi,
        functionName: config.functionName,
        args: config.args
      });

      setTxHash(hash);
    } catch (error) {
      const message = error instanceof Error ? error.message : t.errorTx;
      setTxError(message);
    }
  };

  return (
    <main className="page">
      <header className="hero">
        <div>
          <div className="hero-top">
            <span className="eyebrow">{t.eyebrow}</span>
            <div className="lang-toggle">
              <span className="lang-label">{t.languageLabel}</span>
              <button
                className={`button ghost lang-button ${language === "en" ? "active" : ""}`}
                onClick={() => setLanguage("en")}
                type="button"
              >
                EN
              </button>
              <button
                className={`button ghost lang-button ${language === "ru" ? "active" : ""}`}
                onClick={() => setLanguage("ru")}
                type="button"
              >
                RU
              </button>
            </div>
          </div>
          <h1 className="title">{t.title}</h1>
          <p className="lead">{t.lead}</p>
          <div className="hero-actions">
            {!isMounted ? (
              <span className="badge">{t.loadingWallet}</span>
            ) : mountedIsConnected ? (
              <>
                <span className="badge">{t.walletLabel(walletLabel)}</span>
                <button className="button ghost" onClick={() => disconnect()}>
                  {t.disconnect}
                </button>
              </>
            ) : (
              mountedConnectors.map((connector) => {
                const isConnectorReady =
                  (connector as { ready?: boolean }).ready ?? true;
                const isInjected = connector.id === "injected";
                const isBlocked = isInjected && !hasInjectedProvider;
                return (
                  <button
                    key={connector.id}
                    className="button primary"
                    onClick={() => connect({ connector })}
                    disabled={!isConnectorReady || isConnecting || isBlocked}
                  >
                    {t.connect(connector.name)}
                  </button>
                );
              })
            )}
          </div>
          {isMounted && !hasInjectedProvider && (
            <div className="status warn" style={{ marginTop: "14px" }}>
              {t.noInjected}
            </div>
          )}
          {isMounted && connectErrorMessage && (
            <div className="status warn" style={{ marginTop: "12px" }}>
              {connectErrorMessage}
            </div>
          )}
        </div>
        <div className="card">
          <p className="card-title">{t.contractSnapshot}</p>
          <div className="stack">
            <div>
              <div className="label">{t.activeContract}</div>
              <div>{contractLabel}</div>
            </div>
            <label>
              <span className="label">{t.overrideAddress}</span>
              <input
                className="input"
                value={addressOverride}
                onChange={(event) => setAddressOverride(event.target.value)}
                placeholder="0x..."
              />
            </label>
            <div>
              <div className="label">{t.supportedNetworks}</div>
              <div className="pill-row">
                {chainLabels.map((label) => (
                  <span key={label} className="badge">
                    {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="note">
              {t.defaultChainId}: <strong>{DEFAULT_CHAIN_ID}</strong>
            </div>
          </div>
        </div>
      </header>

      <section className="grid">
        <div className="card">
          <p className="card-title">{t.collectionOverview}</p>
          <div className="stat">
            <span className="muted">{t.token}</span>
            <span>
              {tokenName} ({tokenSymbol})
            </span>
          </div>
          <div className="stat">
            <span className="muted">{t.baseURI}</span>
            <span className="stat-value">{baseURI}</span>
          </div>
          <div className="stat">
            <span className="muted">{t.totalMinted}</span>
            <span>{totalSupply !== null ? totalSupply.toString() : t.na}</span>
          </div>
          <div className="stat">
            <span className="muted">{t.maxSupply}</span>
            <span>{maxSupply !== null ? maxSupply.toString() : t.na}</span>
          </div>
          <div className="stat">
            <span className="muted">{t.owner}</span>
            <span className="stat-value address">{ownerData ?? t.na}</span>
          </div>
        </div>

        <div className="card">
          <p className="card-title">{t.walletSnapshot}</p>
          <div className="stat">
            <span className="muted">{t.wallet}</span>
            <span className="stat-value address">
              {mountedAddress ?? t.notConnected}
            </span>
          </div>
          <div className="stat">
            <span className="muted">{t.balance}</span>
            <span>{balance !== null ? balance.toString() : t.na}</span>
          </div>
        </div>

        <div className="card">
          <p className="card-title">{t.tokenInspector}</p>
          <div className="stack">
            <label>
              <span className="label">{t.tokenIdLabel}</span>
              <input
                className="input"
                value={inspectTokenId}
                onChange={(event) => setInspectTokenId(event.target.value)}
                placeholder="1"
              />
            </label>
            <div className="stat">
              <span className="muted">{t.tokenOwner}</span>
              <span className="stat-value address">{tokenOwnerData ?? t.na}</span>
            </div>
            <div className="stat">
              <span className="muted">{t.tokenURI}</span>
              <span className="stat-value">{tokenURIData ?? t.na}</span>
            </div>
            <div className="stat">
              <span className="muted">{t.approved}</span>
              <span className="stat-value address">{approvedData ?? t.na}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid">
        <div className="card">
          <p className="card-title">{t.royaltyPanel}</p>
          <div className="stack">
            <label>
              <span className="label">{t.tokenIdLabel}</span>
              <input
                className="input"
                value={royaltyTokenId}
                onChange={(event) => setRoyaltyTokenId(event.target.value)}
                placeholder="1"
              />
            </label>
            <label>
              <span className="label">{t.salePriceLabel}</span>
              <input
                className="input"
                value={royaltyPrice}
                onChange={(event) => setRoyaltyPrice(event.target.value)}
                placeholder="1"
              />
            </label>
            <div className="stat">
              <span className="muted">{t.receiverLabel}</span>
              <span className="stat-value address">
                {royaltyData ? royaltyData[0] : t.na}
              </span>
            </div>
            <div className="stat">
              <span className="muted">{t.royaltyAmountLabel}</span>
              <span>
                {royaltyData
                  ? `${formatEther(royaltyData[1])} ETH`
                  : t.na}
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <p className="card-title">{t.actions}</p>
          <div className="note">{actionMeta[action].description}</div>
          <div className="divider" />
          <form className="stack" onSubmit={handleSubmit}>
            <label>
              <span className="label">{t.actionLabel}</span>
              <select
                className="input"
                value={action}
                onChange={(event) => setAction(event.target.value as ActionKind)}
              >
                {Object.entries(actionMeta).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.title}
                  </option>
                ))}
              </select>
            </label>

            {action === "mint" && (
              <label>
                <span className="label">{t.toLabel}</span>
                <input
                  className="input"
                  value={mintTo}
                  onChange={(event) => setMintTo(event.target.value)}
                  placeholder={mountedAddress ?? "0x..."}
                />
              </label>
            )}

            {action === "transfer" && (
              <>
                <label>
                  <span className="label">{t.tokenIdLabel}</span>
                  <input
                    className="input"
                    value={actionTokenId}
                    onChange={(event) => setActionTokenId(event.target.value)}
                    placeholder="1"
                  />
                </label>
                <label>
                  <span className="label">{t.toLabel}</span>
                  <input
                    className="input"
                    value={actionTo}
                    onChange={(event) => setActionTo(event.target.value)}
                    placeholder="0x..."
                  />
                </label>
              </>
            )}

            {action === "approve" && (
              <>
                <label>
                  <span className="label">{t.tokenIdLabel}</span>
                  <input
                    className="input"
                    value={actionTokenId}
                    onChange={(event) => setActionTokenId(event.target.value)}
                    placeholder="1"
                  />
                </label>
                <label>
                  <span className="label">{t.spenderLabel}</span>
                  <input
                    className="input"
                    value={actionSpender}
                    onChange={(event) => setActionSpender(event.target.value)}
                    placeholder="0x..."
                  />
                </label>
              </>
            )}

            {action === "setApprovalForAll" && (
              <>
                <label>
                  <span className="label">{t.operatorLabel}</span>
                  <input
                    className="input"
                    value={operator}
                    onChange={(event) => setOperator(event.target.value)}
                    placeholder="0x..."
                  />
                </label>
                <label>
                  <span className="label">{t.approveAllLabel}</span>
                  <select
                    className="input"
                    value={approveAll ? "true" : "false"}
                    onChange={(event) => setApproveAll(event.target.value === "true")}
                  >
                    <option value="true">true</option>
                    <option value="false">false</option>
                  </select>
                </label>
              </>
            )}

            {action === "burn" && (
              <label>
                <span className="label">{t.tokenIdLabel}</span>
                <input
                  className="input"
                  value={actionTokenId}
                  onChange={(event) => setActionTokenId(event.target.value)}
                  placeholder="1"
                />
              </label>
            )}

            <button
              className="button primary"
              type="submit"
              disabled={!readEnabled || isWriting || isConfirming}
            >
              {isWriting || isConfirming ? t.processing : actionMeta[action].button}
            </button>
          </form>
          <div className="divider" />
          {!readEnabled && (
            <div className="status warn">
              {t.provideContract}
            </div>
          )}
          {txError && <div className="status warn">{txError}</div>}
          {txHash && (
            <div className={`status ${isConfirmed ? "ok" : ""}`}>
              {isConfirmed ? t.confirmedTx : t.pendingTx}: {" "}
              {txHash.slice(0, 10)}...{txHash.slice(-6)}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function verifyNumberString(value: string): string {
  const trimmed = value.trim();
  if (trimmed === "" || !/^\d+$/.test(trimmed)) {
    throw new Error("Invalid number");
  }
  return trimmed;
}

