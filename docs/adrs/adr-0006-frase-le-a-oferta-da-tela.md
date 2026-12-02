# ADR-0006. A frase lê a oferta da tela

- **Status**: Accepted
- **Date**: 2026-11-27

## Context

`useOffer` busca o Intelligent Search direto, em `packages/core/src/sdk/offer/fetcher.ts`. A primeira pintura da PDP sai da query estática do produto. A sessão deixou os dois no preço numérico. A validação local precisa mostrar a frase sem uma conta que mande `priceState`.

## Decision

A frase sai de `priceState` na oferta que o componente já renderiza. `useOffer` e a query estática não mudam. Fora de produção, o mock grava `fsPriceMock` nessa oferta antes do slot de preço lê-la. Produção ignora o mock.

## Consequences

Com `useOffer` ligado, ou antes da query do cliente voltar, o número pode continuar na tela. O mock é a validação desses caminhos na máquina. O aviso da fase seguinte lê o preço que esse slot mostrou, então lê a mesma oferta.
