# Aviso de preço no minicart

> **Last updated**: 2026-11-27

## Overview

O minicart mostra o preço do carrinho e uma frase com os dois valores quando esse preço difere do que a PDP mostrou. O checkout segue. Ficam de fora a frase de preço indisponível, o aviso na tela de carrinho do checkout e o aviso no pagamento.

## System Context

A PDP formata o preço de venda em `ProductDetailsSettings`. O minicart lista as linhas em `CartItem`, dentro de `CartSidebar`. `priceState` não carrega o preço anterior. Nada neste fluxo grava o orderForm.

```mermaid
flowchart LR
    PDP[ProductDetailsSettings] --> Memory[Preço anterior no cliente]
    Cart[CartItem] --> Memory
    Memory --> Notice[Frase dos dois valores]
    Cart --> CheckoutBtn[Botão de checkout]
```

## Building Blocks

| Component | Responsibility | Owns |
|---|---|---|
| `ProductDetailsSettings` | Formata o preço de venda da primeira oferta | O número que a PDP mostra |
| Memória do preço anterior (planned, not yet implemented) | Guarda o preço de venda numérico que a PDP mostrou, por SKU | O mapa no cliente. Não grava `priceState` nem o orderForm |
| `CartItem` | Mostra o preço da linha | A linha do minicart |
| Frase PDP≠carrinho (planned, not yet implemented) | `The price changed since the product page: from {previous} to {current}.` | O texto do aviso |
| `CartSidebar` | O botão de checkout chama `useCheckoutButton` | A saída para o checkout |
| `applyPriceMock` | Fora de produção, troca o `priceState` do carrinho | Os modos `missing`, `unavailable`, `gift`, `priced` |
| Modo `pdp-divergence` (planned, not yet implemented) | Fora de produção, faz o preço lembrado diferir do preço da linha | Nada em produção |

```mermaid
flowchart TB
    PDP[ProductDetailsSettings] --> Memory[Memória do preço anterior]
    Memory --> Notice[Frase PDP diferente do carrinho]
    CartItem --> Notice
    Mock[pdp-divergence] --> Memory
    CartSidebar --> CheckoutBtn[useCheckoutButton]
```

## Key Flows

### Preço lembrado (planned, not yet implemented)

Quando o slot da PDP mostra um número, a memória guarda esse preço de venda para o SKU. Quando o slot mostra a frase de indisponível, a memória não guarda número para esse SKU. A memória vive na aba. Não vai para `localStorage` de produção nem para o orderForm.

```mermaid
sequenceDiagram
    participant PDP as ProductDetailsSettings
    participant Memory as Memória do cliente
    PDP->>Memory: preço de venda numérico, por SKU
```

### Aviso no minicart (planned, not yet implemented)

`CartItem` lê o preço de venda da linha e o número guardado para o mesmo SKU. Os dois são números e diferem: a linha mostra o preço do carrinho e a frase com `{previous}` e `{current}`. São iguais, ou falta um número: a linha fica como está, sem a frase. `useCheckoutButton` continua habilitado.

```mermaid
sequenceDiagram
    participant Item as CartItem
    participant Memory as Memória do cliente
    participant Btn as useCheckoutButton
    Item->>Memory: SKU
    Memory-->>Item: preço anterior
    Item-->>Item: frase com os dois valores
    Item->>Btn: habilitado
```

### Mock `pdp-divergence` (planned, not yet implemented)

`readPriceMock` hoje aceita `missing`, `unavailable`, `gift` e `priced`, e devolve `null` em produção. O modo `pdp-divergence` entra nessa lista. Fora de produção, ele grava um preço anterior diferente do preço de venda da linha, para a frase aparecer sem o backend. A diferença é fixa e não é regra de preço.

```mermaid
sequenceDiagram
    participant Switch as PriceMockSwitch
    participant Memory as Memória do cliente
    participant Item as CartItem
    Switch->>Memory: preço anterior diferente da linha
    Memory->>Item: frase
```

## Data Model

O mapa é SKU para o preço de venda numérico que a PDP mostrou. Some com a aba.

```mermaid
erDiagram
    SKU ||--o| ShownPrice : remembered
    ShownPrice {
        number sellingPrice
    }
```

## Interfaces

| Interface | Direction | Contract |
|---|---|---|
| Memória do preço anterior | Exposes (planned, not yet implemented) | SKU → preço de venda numérico, ou ausência |
| Frase | Exposes (planned, not yet implemented) | `The price changed since the product page: from {previous} to {current}.` |
| `fsPriceMock` | Consumes (planned, not yet implemented) | Acrescenta `pdp-divergence`. Ausente em produção |
| `useCheckoutButton` | Consumes | Permanece habilitado neste aviso |

## Cross-Cutting Concerns

Produção não lê `fsPriceMock`. O carrinho do checkout não lê esta memória.

## References

| Doc | Why it matters here |
|---|---|
| [adr-0007](../adrs/adr-0007-preco-anterior-fica-no-cliente.md) | O preço anterior fica no cliente e o checkout segue |
| [adr-0006](../adrs/adr-0006-frase-le-a-oferta-da-tela.md) | O aviso lê o preço que o slot da PDP mostrou |
| [tdd-frase-preco-descoberta](tdd-frase-preco-descoberta.md) | O slot da PDP e a frase de indisponível, que não geram este aviso |
