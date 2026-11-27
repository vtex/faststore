# Frase do preço na descoberta

> **Last updated**: 2026-11-27

## Overview

PDP, prateleira e busca mostram a frase no lugar do preço de venda quando a oferta que a tela renderiza tem `priceState.available === false`, e a compra fica desabilitada. O minicart já faz a frase e fica de fora. Ficam de fora o aviso de preço mudado, o checkout, loading, Try again, Sign in, `useOffer` e a query estática.

## System Context

O comprador vê a PDP, o card da prateleira e o item da busca. Cada um formata um número com `useFormattedPrice`. A oferta GraphQL já pode trazer `priceState`, porque `StoreOffer.priceState` repassa `root.priceState` para `resolvePriceState`. Os fragmentos dessas telas não pedem o campo.

```mermaid
flowchart LR
    Shopper[Comprador] --> PDP[ProductDetailsSettings]
    Shopper --> Card[ProductCard]
    Shopper --> Search[SearchProductItem]
    PDP --> Format[useFormattedPrice]
    Card --> Format
    Search --> Format
    PDP --> Buy[useBuyButton]
    Search --> Buy
    Fragments[Fragmentos sem priceState] --> PDP
    Fragments --> Card
    Fragments --> Search
    Offer[StoreOffer.priceState] -.-> Fragments
```

## Building Blocks

| Component | Responsibility | Owns |
|---|---|---|
| `formatCartLinePrice` | Com `available === false`, devolve a frase de login ou a genérica. Com `showReason` falso, devolve `''` | O texto do preço |
| `DEFAULT_CART_PRICE_MESSAGES` | Defaults `Sign in to see the price` e `Calculating` | As duas frases quando a seção não manda `priceMessages` |
| `ProductDetailsSettings` | Formata `price` e `listPrice` da primeira oferta e renderiza `BuyButton` | A PDP |
| `ProductCard` | Formata `lowPrice` e o `listPrice` de `offers[0]` | Prateleira e listagem |
| `SearchProductItem` | Formata `lowPrice` e abre a compra e a matriz de SKU | A busca |
| `SKUMatrixSidebar` (planned, not yet implemented) | Aplica a mesma frase e desabilita a compra de cada variante | O preço da matriz aberta pela busca |
| `applyPriceMock` | Fora de produção, troca `priceState` dos itens do carrinho a partir de `fsPriceMock` | O carrinho em desenvolvimento |
| Mock da oferta da tela (planned, not yet implemented) | Grava o mesmo `fsPriceMock` na oferta que PDP, card e busca já leem | Nada em produção |
| Compra desabilitada (planned, not yet implemented) | O botão de compra não adiciona o item quando `available` é `false` | A ação de compra da descoberta |

```mermaid
flowchart TB
    subgraph Built
        Offer[StoreOffer.priceState] --> Resolve[resolvePriceState]
        Cart[useCart] --> MockCart[applyPriceMock]
        Phrase[formatCartLinePrice] --> Messages[DEFAULT_CART_PRICE_MESSAGES]
    end
    subgraph Planned
        Slots[PDP, card e busca] --> Phrase
        MockOffer[Mock da oferta] --> Slots
        Slots --> Disabled[Compra desabilitada]
    end
```

## Key Flows

### Número na descoberta

`ProductCard` e `SearchProductItem` passam `lowPrice` para o formatter `useFormattedPrice`. `ProductDetailsSettings` passa `price` ou `priceWithTaxes`, vezes `unitMultiplier`. O preço de lista segue o mesmo formatter. `offers[0].availability` escolhe fora de estoque. Nenhum dos três lê `priceState`. Os fragmentos `ProductSummary_product`, `ProductDetailsFragment_product` e `ProductSKUMatrixSidebarFragment_product` não selecionam o campo.

```mermaid
sequenceDiagram
    participant Slot as PDP, card ou busca
    participant Price as useFormattedPrice
    Slot->>Price: lowPrice ou price
    Price-->>Slot: número
```

### Frase na oferta indisponível (planned, not yet implemented)

O slot lê `priceState` da oferta que já usa para lista e estoque, `offers[0]` no card e na busca, a primeira oferta na PDP. O preço de venda chama `formatCartLinePrice` com `showReason` verdadeiro e `DEFAULT_CART_PRICE_MESSAGES`. `PRICE_REQUIRES_LOGIN` usa `login`. Qualquer outra chave, inclusive vazia, usa `generic`. O preço de lista chama a mesma função com `showReason` falso e recebe `''`. `available` diferente de `false` devolve o número que a tela já mostrava. Preço 0 nesse caso continua 0.

```mermaid
sequenceDiagram
    participant Slot as PDP, card ou busca
    participant Format as formatCartLinePrice
    Slot->>Format: oferta.priceState, showReason true
    Format-->>Slot: frase ou número
    Slot->>Format: preço de lista, showReason false
    Format-->>Slot: texto vazio
```

### Compra desabilitada (planned, not yet implemented)

`ProductDetailsSettings` e `SearchProductItem` montam a compra com `useBuyButton`. `ProductCard` chama `onButtonClick` quando o card tem botão. Com `available === false`, esse controle fica desabilitado e não adiciona o item. `availability === OutOfStock` continua o botão de indisponível de estoque que já existe.

```mermaid
sequenceDiagram
    participant Slot as PDP, card ou busca
    participant Buy as useBuyButton
    Slot->>Slot: priceState.available false
    Slot-->>Buy: não chama
```

### Mock local da oferta (planned, not yet implemented)

`readPriceMock` lê `fsPriceMock` e devolve `null` em produção e no servidor. Os modos desta fase são `missing`, `unavailable`, `gift` e `priced`, os mesmos de `applyPriceMock`. O mock grava o `priceState` correspondente na oferta renderizada antes do slot formatar. `unavailable` grava `available: false` e `PRICE_REQUIRES_LOGIN`. `missing` tira `priceState`. `gift` e `priced` gravam `available: true`. O modo `pdp-divergence` não entra aqui.

```mermaid
sequenceDiagram
    participant Switch as PriceMockSwitch
    participant Store as localStorage fsPriceMock
    participant Offer as Oferta renderizada
    participant Slot as PDP, card ou busca
    Switch->>Store: modo
    Store->>Offer: priceState
    Offer->>Slot: formatCartLinePrice
```

## Data Model

`StoreOfferPriceState` é `available: Boolean!` e `reasonKey: String`. A tela lê esse objeto na oferta. Não lê `priceVariations`.

```mermaid
erDiagram
    StoreOffer ||--|| StoreOfferPriceState : priceState
    StoreOfferPriceState {
        boolean available
        string reasonKey
    }
```

## Interfaces

| Interface | Direction | Contract |
|---|---|---|
| `StoreOffer.priceState` | Consumes | `resolvePriceState(root.priceState)` em `packages/api/src/platforms/vtex/resolvers/offer.ts` |
| Fragmentos de PDP, card, busca e matriz | Consumes (planned, not yet implemented) | `priceState { available reasonKey }` na oferta que a tela já seleciona |
| `fsPriceMock` | Consumes | `missing`, `unavailable`, `gift`, `priced`. Ausente em produção |
| `useOffer` | Consumes | `GET /api/intelligent-search/product_search?query=sku.id:`. Sem `priceState` |
| `priceMessages` do minicart | Consumes | Só a seção do carrinho. A descoberta usa `DEFAULT_CART_PRICE_MESSAGES` |

## Cross-Cutting Concerns

Pedir `priceState` muda o hash da persisted query uma vez. Produção não lê `fsPriceMock`.

## References

| Doc | Why it matters here |
|---|---|
| [adr-0005](../adrs/adr-0005-frase-na-descoberta.md) | A frase, a lista vazia e a compra desabilitada |
| [adr-0006](../adrs/adr-0006-frase-le-a-oferta-da-tela.md) | A oferta renderizada, o mock, `useOffer` e a query estática |
| [adr-0001](../adrs/adr-0001-contrato-do-price-state.md) | `available` e `reasonKey` publicado como `String` |
| [adr-0002](../adrs/adr-0002-brinde-nao-e-preco-indisponivel.md) | Preço 0 com `available` diferente de `false` não é a frase |
| [tdd-frase-preco-minicart](tdd-frase-preco-minicart.md) | `formatCartLinePrice` e o mock do carrinho |
| [frase-do-preco-fica-na-vitrine](../knowledge/frase-do-preco-fica-na-vitrine.md) | A frase fica na vitrine, não num rótulo da API |

## Open Questions

A frase editada em `priceMessages` na seção do minicart não chega na PDP, na prateleira nem na busca. Essas seções não têm o campo.
