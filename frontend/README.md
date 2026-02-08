# Frontend (Next.js + Wagmi + Viem)

This UI connects to `RoyaltyNFT` and lets you read collection state, check royalties, and send transactions.

What you can do
- Read name, symbol, base URI, total minted, max supply, owner
- Inspect token owner, tokenURI, approved address
- Calculate royalties with ERC-2981
- Mint, transfer, approve, set approval for all, burn

Setup (Git Bash)
1. `cd /d/dev/Solidity/solidity-erc721-royalty-playground_git/frontend`
2. `npm install`
3. Copy `frontend/.env.local.example` to `frontend/.env.local`
4. Set your contract address in `frontend/.env.local`
5. `npm run dev`

Environment
- `NEXT_PUBLIC_CONTRACT_ADDRESS`: deployed contract address
- `NEXT_PUBLIC_CHAIN_ID`: chain id, default `31337` (Anvil)

Notes
- If the UI shows "Not set", the contract address is missing or invalid.
- After editing `.env.local`, restart `npm run dev`.

<details>
<summary>Русский</summary>

Этот интерфейс подключается к `RoyaltyNFT` и позволяет читать состояние коллекции, проверять роялти и отправлять транзакции.

Что доступно
- Чтение name, symbol, base URI, total minted, max supply, owner
- Проверка ownerOf, tokenURI, approved
- Расчет роялти по ERC-2981
- Чеканка (mint), переводы, одобрения (approve), set approval for all, сжигание (burn)

Запуск (Git Bash)
1. `cd /d/dev/Solidity/solidity-erc721-royalty-playground_git/frontend`
2. `npm install`
3. Скопируйте `frontend/.env.local.example` в `frontend/.env.local`
4. Укажите адрес контракта в `frontend/.env.local`
5. `npm run dev`

Переменные окружения
- `NEXT_PUBLIC_CONTRACT_ADDRESS`: адрес контракта
- `NEXT_PUBLIC_CHAIN_ID`: id сети, по умолчанию `31337` (Anvil)

Примечания
- Если в UI написано "Не задан", значит адрес контракта не указан или неверный.
- После изменения `.env.local` перезапустите `npm run dev`.
</details>