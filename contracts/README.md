# Contracts (Foundry)

This folder contains the ERC-721 contract with ERC-2981 royalties and its tests.

Contents
- `contracts/src/RoyaltyNFT.sol`
- `contracts/test/RoyaltyNFT.t.sol`
- `contracts/script/DeployRoyaltyNFT.s.sol`

Setup
1. Install dependencies:
```bash
forge install foundry-rs/forge-std
```
2. Build:
```bash
forge build
```
3. Test:
```bash
forge test
```

Deploy (local Anvil)
```bash
forge script script/DeployRoyaltyNFT.s.sol:DeployRoyaltyNFT \
  --rpc-url http://127.0.0.1:8545 \
  --private-key <PRIVATE_KEY_FROM_ANVIL> \
  --broadcast
```

Notes
- `--broadcast` sends a real transaction. Without it, Forge runs a dry-run only.
- Royalties are expressed in basis points (bps). `500` = 5%.
- Optional env variables: `NFT_NAME`, `NFT_SYMBOL`, `NFT_BASE_URI`, `NFT_MAX_SUPPLY`, `ROYALTY_RECEIVER`, `ROYALTY_FEE_BPS`.

<details>
<summary>Русский</summary>

В этой папке лежит контракт ERC-721 с роялти ERC-2981 и тесты.

Содержимое
- `contracts/src/RoyaltyNFT.sol`
- `contracts/test/RoyaltyNFT.t.sol`
- `contracts/script/DeployRoyaltyNFT.s.sol`

Установка
1. Установите зависимости:
```bash
forge install foundry-rs/forge-std
```
2. Сборка:
```bash
forge build
```
3. Тесты:
```bash
forge test
```

Деплой (локальный Anvil)
```bash
forge script script/DeployRoyaltyNFT.s.sol:DeployRoyaltyNFT \
  --rpc-url http://127.0.0.1:8545 \
  --private-key <PRIVATE_KEY_FROM_ANVIL> \
  --broadcast
```

Примечания
- `--broadcast` отправляет реальную транзакцию. Без него Forge делает только dry-run.
- Роялти задаются в bps. `500` = 5%.
- Опциональные переменные: `NFT_NAME`, `NFT_SYMBOL`, `NFT_BASE_URI`, `NFT_MAX_SUPPLY`, `ROYALTY_RECEIVER`, `ROYALTY_FEE_BPS`.
</details>