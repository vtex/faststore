# Aviso de preço no pagamento

> **Last updated**: 2026-11-27

## Overview

Pagamento e revisão mostram o preço novo de cada produto que mudou desde o carrinho, com uma frase que cita o produto. Fechar o pedido continua habilitado. A confirmação repete a frase debaixo do endereço. Ficam de fora o aviso da PDP e o bloqueio de linha indisponível.

## System Context

O repositório é `vtex/vcs.checkout-ui`. O carrinho já mostrou um preço de venda por linha. O pagamento lê o preço vigente. `checkout.coffee` tem o hash `order-placed`. `SummaryViewModel.totalLabel` continua a soma dos totalizadores.

```mermaid
flowchart LR
    CartPrice[Preço mostrado no carrinho] --> Notice[Frase por produto]
    PayPrice[Preço no pagamento] --> Notice
    Notice --> Pay[Pagamento e revisão]
    Notice --> Done["order-placed"]
    Pay --> Submit["button.submit"]
```

## Building Blocks

| Component | Responsibility | Owns |
|---|---|---|
| Preço do carrinho (planned, not yet implemented) | Guarda o preço de venda que a própria tela de carrinho do checkout mostrou | O número anterior, no checkout. Não lê a memória da vitrine |
| Preço no pagamento | O preço vigente da linha quando o comprador chega ao pagamento | O número novo |
| Frase do produto (planned, not yet implemented) | `The price of {product} changed since the cart: from {previous} to {current}.` | Uma frase por produto mudado |
| `.payment-submit-wrap > button.submit` | Fecha o pedido | O pagamento |
| Hash `order-placed` (planned, not yet implemented) | Repete a frase debaixo do endereço | A confirmação |
| `SummaryViewModel` | Soma totalizadores | O total, sem esta frase |
| Mock `order-divergence` (planned, not yet implemented) | Fora de produção, faz o preço do carrinho diferir do preço no pagamento | Nada no bundle de produção |

```mermaid
flowchart TB
    Previous[Preço do carrinho] --> Phrase[Frase por produto]
    Current[Preço no pagamento] --> Phrase
    Phrase --> Steps[Pagamento e revisão]
    Phrase --> Placed[order-placed]
    Submit[button.submit] --> Placed
```

## Key Flows

### Aviso antes de fechar (planned, not yet implemented)

No pagamento e na revisão, cada produto cujo preço de venda numérico difere do preço guardado no carrinho mostra o preço novo e a frase. `{product}` é o nome da linha. `{previous}` é o preço do carrinho. `{current}` é o preço vigente. Frete e outros ajustes não entram. `.payment-submit-wrap > button.submit` permanece habilitado. `totalLabel` não muda.

```mermaid
sequenceDiagram
    participant Pay as Pagamento e revisão
    participant Line as Linha
    participant Btn as button.submit
    Pay->>Line: preços numéricos diferentes
    Line-->>Pay: frase com o nome do produto
    Pay->>Btn: habilitado
```

### Confirmação (planned, not yet implemented)

No hash `order-placed`, a mesma frase de cada produto fica debaixo do endereço. O total exibido continua o totalizer.

```mermaid
sequenceDiagram
    participant Done as order-placed
    participant Line as Linha mudada
    Done->>Line: frase debaixo do endereço
```

### Mock `order-divergence` (planned, not yet implemented)

O interruptor de desenvolvimento, fora do bundle de produção, grava um preço de carrinho diferente do preço vigente. A diferença é fixa e não é regra de preço. O modo `pdp-divergence` não entra aqui.

```mermaid
sequenceDiagram
    participant Switch as Interruptor de desenvolvimento
    participant Pay as Pagamento
    Switch->>Pay: preço anterior diferente
    Pay-->>Pay: frase do produto
```

## Data Model

Por linha: nome, preço de venda mostrado no carrinho, preço de venda vigente. A frase existe só quando os dois preços são números e diferem.

```mermaid
erDiagram
    Line ||--|| CartPrice : showed
    Line ||--|| PayPrice : binds
    Line {
        string name
        number cartSellingPrice
        number currentSellingPrice
    }
```

## Interfaces

| Interface | Direction | Contract |
|---|---|---|
| Frase | Exposes (planned, not yet implemented) | `The price of {product} changed since the cart: from {previous} to {current}.` |
| `button.submit` | Consumes | Permanece habilitado |
| `order-placed` | Exposes (planned, not yet implemented) | A frase debaixo do endereço |
| `SummaryViewModel.totalLabel` | Consumes | Totalizadores, sem a frase |
| Mock | Consumes (planned, not yet implemented) | Modo `order-divergence`, ausente em produção |

## Cross-Cutting Concerns

O teste deste repositório é `corepack yarn test`.

## References

| Doc | Why it matters here |
|---|---|
| [adr-0009](../adrs/adr-0009-aviso-cita-o-produto.md) | A frase cita o produto, a confirmação repete, o fechamento segue |
| [adr-0007](../adrs/adr-0007-preco-anterior-fica-no-cliente.md) | O preço anterior fica no cliente. A frase da PDP é outra |
| [adr-0008](../adrs/adr-0008-checkout-nao-avanca-sem-preco.md) | Linha indisponível bloqueia. Preço mudado não bloqueia |
| [tdd-checkout-sem-preco](tdd-checkout-sem-preco.md) | Os controles e o totalizer que este aviso não muda |
