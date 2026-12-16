# Checkout não avança sem preço

> **Last updated**: 2026-11-27

## Overview

O checkout desabilita continuar e fechar o pedido quando alguma linha tem `priceState.available === false`. A frase da linha permanece a do PR 1728. O totalizer não muda. Ficam de fora os avisos de preço mudado, loading, Try again e Sign in.

## System Context

O repositório é `vtex/vcs.checkout-ui`, branch `feat/cart-line-price-state`. `ItemViewModel` já guarda `priceState` e troca o label pela frase. `SummaryViewModel.totalLabel` soma totalizadores. Os controles que avançam são `#cart-to-orderform`, `#go-to-shipping` e `.payment-submit-wrap > button.submit`.

```mermaid
flowchart LR
    OrderForm[Item do orderForm] --> ItemVM[ItemViewModel]
    ItemVM --> Label[Frase da linha]
    ItemVM --> Gate[Controles de avançar]
    Summary[SummaryViewModel] --> Total[totalLabel]
```

## Building Blocks

| Component | Responsibility | Owns |
|---|---|---|
| `ItemViewModel` | Guarda `priceState`. Com `available === false`, `priceLabel`, `sellingPriceLabel`, `valueLabel` e `listPriceLabel` devolvem a frase | A linha |
| `SummaryViewModel` | `totalLabel` soma totalizadores | O total do pedido |
| `#cart-to-orderform` | Segue do carrinho para o order form | O avanço do carrinho |
| `#go-to-shipping` | Segue do perfil para a entrega | O avanço do perfil |
| `.payment-submit-wrap > button.submit` | Fecha o pedido | O pagamento |
| Bloqueio (planned, not yet implemented) | Desabilita esses controles quando alguma linha tem `available === false` | A ida adiante |
| Mock `unavailable` (planned, not yet implemented) | Fora de produção, marca a linha com `available: false` | Nada no bundle de produção |

```mermaid
flowchart TB
    ItemVM[ItemViewModel] --> Label[Frase já entregue]
    ItemVM --> Gate[Bloqueio]
    Gate --> CartBtn["#cart-to-orderform"]
    Gate --> ShipBtn["#go-to-shipping"]
    Gate --> PayBtn["button.submit"]
    Summary[SummaryViewModel] --> Total[totalLabel sem mudança]
```

## Key Flows

### Frase da linha

`ItemViewModel.update` grava `data.priceState`. Sem o campo, `@priceState` fica `null`. Com `available === false`, os quatro labels devolvem `cart.priceRequiresLogin` para `PRICE_REQUIRES_LOGIN` e `cart.priceCalculating` para qualquer outra chave. Zero com `available` diferente de `false`, ou sem `priceState`, continua `global.free`. `isGift` continua `data.isGift`. Os templates não mudam.

```mermaid
sequenceDiagram
    participant Form as OrderForm item
    participant VM as ItemViewModel
    Form->>VM: priceState
    VM-->>VM: frase nos quatro labels
```

### Total intacto

`SummaryViewModel.totalLabel` soma totalizadores. Este fluxo não lê `priceState`. Uma linha indisponível pode permanecer dentro dessa soma.

```mermaid
sequenceDiagram
    participant Summary as SummaryViewModel
    Summary-->>Summary: totalLabel pelos totalizadores
```

### Avanço desabilitado (planned, not yet implemented)

Alguma linha com `available === false` desabilita `#cart-to-orderform`, `#go-to-shipping` e `.payment-submit-wrap > button.submit`. Nenhuma linha nesse estado deixa os três como estão. A frase da linha não muda. `summary-vm.coffee` não muda.

```mermaid
sequenceDiagram
    participant VM as ItemViewModel
    participant Cart as #cart-to-orderform
    participant Ship as #go-to-shipping
    participant Pay as button.submit
    VM->>Cart: disabled
    VM->>Ship: disabled
    VM->>Pay: disabled
```

### Mock local (planned, not yet implemented)

O interruptor de desenvolvimento marca as linhas com `available: false` no modo `unavailable`. O bundle de produção não inclui o interruptor. Ele não lê o `fsPriceMock` da vitrine.

```mermaid
sequenceDiagram
    participant Switch as Interruptor de desenvolvimento
    participant VM as ItemViewModel
    Switch->>VM: available false
    VM->>VM: frase e controles desabilitados
```

## Data Model

`priceState` no item do orderForm é `{ available, reasonKey }` ou ausência. O total continua o totalizer.

```mermaid
erDiagram
    OrderFormItem ||--o| PriceState : priceState
    PriceState {
        boolean available
        string reasonKey
    }
```

## Interfaces

| Interface | Direction | Contract |
|---|---|---|
| `ItemViewModel.priceState` | Consumes | Objeto com `available` e `reasonKey`, ou `null` |
| `cart.priceRequiresLogin` / `cart.priceCalculating` | Consumes | Frases já presentes em `src/script/locale/` |
| Controles de avançar | Exposes (planned, not yet implemented) | `disabled` quando alguma linha tem `available === false` |
| `SummaryViewModel.totalLabel` | Consumes | Soma de totalizadores, sem `priceState` |

## Cross-Cutting Concerns

O teste deste repositório é `corepack yarn test`. O plano da linha usou `test/item-vm-test.js` e `test/price-state-locale-test.js`.

## References

| Doc | Why it matters here |
|---|---|
| [adr-0008](../adrs/adr-0008-checkout-nao-avanca-sem-preco.md) | O avanço para e o totalizer fica |
| [PR 1728](https://github.com/vtex/vcs.checkout-ui/pull/1728) | A frase da linha já está entregue e o fechamento ainda não trava |
| [checkout-ui-fora-do-caminho-critico](../knowledge/checkout-ui-fora-do-caminho-critico.md) | O total do pedido continua no totalizer |
