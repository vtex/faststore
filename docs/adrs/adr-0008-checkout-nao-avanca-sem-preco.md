# ADR-0008. Checkout não avança sem preço

- **Status**: Accepted
- **Date**: 2026-11-27

## Context

O [PR 1728](https://github.com/vtex/vcs.checkout-ui/pull/1728) mostra a frase na linha quando `available` é `false` e não cria bloqueio no fechamento. O total do pedido continua a soma dos totalizadores em `summary-vm.coffee`. O protótipo, em US-12, não deixa continuar nem fechar o pedido nesse estado.

## Decision

Continuar e fechar o pedido ficam desabilitados quando alguma linha tem `available: false`. A frase da linha permanece a do PR 1728. `summary-vm.coffee` não muda. O totalizer não é recalculado a partir de `priceState`.

## Consequences

Uma linha indisponível pode continuar dentro da soma do totalizer enquanto o Checkout não mudar esse totalizador. O comprador não avança. O aviso de preço mudado não usa este bloqueio. Loading fica na tela que já espera o orderForm. Esta entrega não desenha um estado de loading. O carrinho do checkout não repete o aviso da PDP: [adr-0007](adr-0007-preco-anterior-fica-no-cliente.md).
