# ADR-0005. Frase na descoberta

- **Status**: Accepted
- **Date**: 2026-11-27

## Context

O minicart troca o preço de venda pela frase quando `priceState.available` é `false`, e deixa o preço de lista vazio. PDP, prateleira e busca formatam o número com `useFormattedPrice` e mantêm a compra. O protótipo desenha Try again nesse estado. Esta entrega não cria esse botão.

## Decision

Na PDP, na prateleira e na busca, o preço de venda passa por `formatCartLinePrice`. Com `available: false`, o texto é a frase de login ou a frase genérica. O preço de lista usa `showReason` falso e fica vazio. A compra nessas telas fica desabilitada e não adiciona o item. Fora de estoque continua o caminho que já existe. Preço 0 com `available` diferente de `false` continua o número 0. Try again e Sign in não entram.

## Consequences

Pedir `priceState` nos fragmentos dessas telas muda o hash da persisted query uma vez. Sem o campo na origem, o BFF devolve `available: true` e o número permanece. O botão de compra e o botão de fora de estoque seguem distintos. A frase editada no CMS do minicart não chega nessas seções: elas usam os defaults de `formatCartLinePrice`. Loading fica na tela que já espera o dado. Esta entrega não desenha um estado de loading.
