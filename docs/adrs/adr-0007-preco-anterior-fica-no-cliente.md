# ADR-0007. Preço anterior fica no cliente

- **Status**: Accepted
- **Date**: 2026-11-27

## Context

`priceState` traz `available` e `reasonKey`. Não traz o preço que a PDP mostrou. O protótipo, em US-09, mostra os dois valores e deixa o checkout seguir quando o carrinho difere da PDP.

## Decision

A vitrine guarda no cliente o preço de venda que a PDP mostrou para o SKU. O minicart mostra o preço do carrinho e a frase `The price changed since the product page: from {previous} to {current}.` A frase só aparece quando os dois valores são números e diferem. O botão de checkout continua habilitado. O número não vai para o orderForm nem para `priceState`.

## Consequences

Recarregar a aba perde o preço anterior se ele só estiver em memória. O carrinho do checkout não repete esta frase: ele não lê a memória da vitrine, e o preço não vai para o orderForm. Um preço indisponível, sem número, não gera este aviso.
