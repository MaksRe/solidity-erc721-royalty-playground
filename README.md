# solidity-erc721-royalty-playground

A minimal ERC-721 collection with ERC-2981 royalties, Foundry tests, and a Next.js UI.

Features
- ERC-721 core: mint, transfer, approvals, burn
- ERC-2981 royalties: default and per-token
- Foundry unit tests
- Next.js UI built with Wagmi + Viem

Structure
- `contracts/` Solidity contracts and Foundry tests
- `frontend/` Next.js UI
- `shared/` optional ABI and address artifacts

Prerequisites
- Foundry (`forge`, `anvil`)
- Node.js 18+ and npm

Quick start (local)
1. Start a local chain in Git Bash:
```bash
anvil
```
2. Install contract dependencies (from `contracts/`):
```bash
cd /d/dev/Solidity/solidity-erc721-royalty-playground_git/contracts
forge install foundry-rs/forge-std
```
3. Build and test:
```bash
forge build
forge test
```
4. Deploy the collection:
```bash
forge script script/DeployRoyaltyNFT.s.sol:DeployRoyaltyNFT \
  --rpc-url http://127.0.0.1:8545 \
  --private-key <PRIVATE_KEY_FROM_ANVIL> \
  --broadcast
```
5. Set the contract address in `frontend/.env.local`:
```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_CHAIN_ID=31337
```
6. Run the UI:
```bash
cd /d/dev/Solidity/solidity-erc721-royalty-playground_git/frontend
npm install
npm run dev
```

Deploy script env overrides
- `NFT_NAME`, `NFT_SYMBOL`, `NFT_BASE_URI`
- `NFT_MAX_SUPPLY`
- `ROYALTY_RECEIVER`, `ROYALTY_FEE_BPS`

<details>
<summary>Русский</summary>

Минимальная коллекция ERC-721 с роялти ERC-2981, тестами Foundry и UI на Next.js.

Возможности
- ERC-721: чеканка (mint), переводы, одобрения (approve), сжигание (burn)
- Роялти ERC-2981: по умолчанию и для конкретных токенов
- Юнит-тесты Foundry
- UI на Next.js с Wagmi + Viem

Структура
- `contracts/` Solidity контракты и Foundry тесты
- `frontend/` интерфейс Next.js
- `shared/` опциональные ABI и адреса

Требования
- Foundry (`forge`, `anvil`)
- Node.js 18+ и npm

Быстрый запуск (локально)
1. Запустите локальную сеть в Git Bash:
```bash
anvil
```
2. Установите зависимости для контрактов (из `contracts/`):
```bash
cd /d/dev/Solidity/solidity-erc721-royalty-playground_git/contracts
forge install foundry-rs/forge-std
```
3. Сборка и тесты:
```bash
forge build
forge test
```
4. Деплой коллекции:
```bash
forge script script/DeployRoyaltyNFT.s.sol:DeployRoyaltyNFT \
  --rpc-url http://127.0.0.1:8545 \
  --private-key <PRIVATE_KEY_FROM_ANVIL> \
  --broadcast
```
5. Укажите адрес контракта в `frontend/.env.local`:
```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_CHAIN_ID=31337
```
6. Запустите UI:
```bash
cd /d/dev/Solidity/solidity-erc721-royalty-playground_git/frontend
npm install
npm run dev
```

Переменные для скрипта деплоя
- `NFT_NAME`, `NFT_SYMBOL`, `NFT_BASE_URI`
- `NFT_MAX_SUPPLY`
- `ROYALTY_RECEIVER`, `ROYALTY_FEE_BPS`
</details>