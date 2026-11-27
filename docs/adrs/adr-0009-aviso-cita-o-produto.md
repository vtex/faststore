# ADR-0009. Aviso de pagamento cita o produto

- **Status**: Accepted
- **Date**: 2026-11-27

## Context

O protótipo, em US-10, avisa no pagamento e na revisão que o preço de um produto mudou desde o carrinho. A frase cita esse produto, não o total do pedido. A confirmação repete a frase debaixo do endereço. Fechar o pedido continua habilitado.

## Decision

Pagamento e revisão mostram o preço novo e a frase `The price of {product} changed since the cart: from {previous} to {current}.` A confirmação, no hash `order-placed`, repete a frase debaixo do endereço. Fechar o pedido continua habilitado. O totalizer não é recalculado.

## Consequences

Frete e outros ajustes não entram na frase. Mais de um produto mudado produz uma frase por produto. O aviso da PDP usa a outra frase, a do ADR-0007.
