# ADR-0010. Try again de preço só na PDP

- **Status**: Accepted
- **Date**: 2026-12-14

## Context

O protótipo, em US-02, desenha Try again quando o preço não é calculado. O roadmap `preco-telas-e-mock` deixou o botão em Open Questions na fase 1. Um botão simulado entrou no código: ele ligava um texto de cálculo por 1200 ms e não fazia request. A tela mentia.

O botão de prateleira multiplicava gatilhos na mesma consulta. O retry manual também não pode esconder requests extras atrás da política de retry do SWR.

## Decision

O Try again existe apenas na PDP, quando `reasonKey` é `PRICE_REQUEST_FAILED`. O clique pede a oferta de novo pela consulta do produto, uma request por clique, sem a política de retry do SWR. O botão fica desabilitado durante a request real. O loading dura o tempo da request, não um timer fixo.

Depois de uma falha, o botão fica desabilitado por 2 s. Depois da segunda, por 4 s. Depois da terceira, para até o fim da janela. O limite é de 3 tentativas por SKU em uma janela de 60 s. O contador não aparece na tela; o que aparece é a espera (`Try again in 2s`). O estado fica em `sessionStorage`, por SKU, então o F5 lê a mesma janela. Uma resposta 429 bloqueia na hora, sem consumir as outras tentativas. Um preço disponível limpa o estado.

O limite de requests fica no BFF e no upstream, por sessão e por IP. O botão só evita cliques repetidos.

## Consequences

Prateleira e busca não têm o botão. Recarregar a página ainda envia uma nova consulta de produto; portanto, o limite do frontend é UX, não proteção. Uma janela nova abre 60 s depois da primeira falha. `Sign in` continua como estava. O mock `fsPriceMock` também vale na resposta do retry: com `request-error`, a resposta conta como falha e o limite avança.