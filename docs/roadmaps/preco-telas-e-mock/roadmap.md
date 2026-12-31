# Telas do preço e mock local — Roadmap

> **Status**: Checked
> **Last updated**: 2026-11-27

## Goal

Quem vê um preço indisponível lê a frase no lugar do número, e quem vê o preço mudar entre telas lê os dois valores. O mock local liga esses estados sem o backend.

## Phases

| # | Phase | Depends on | Docs | Status | Jira |
|---|---|---|---|---|---|
| 1 | Frase na descoberta | — | done: [tdd](../../tdds/tdd-frase-preco-descoberta.md), [adr-0005](../../adrs/adr-0005-frase-na-descoberta.md), [adr-0006](../../adrs/adr-0006-frase-le-a-oferta-da-tela.md) | Pending | |
| 2 | Aviso no minicart | #1 | done: [tdd](../../tdds/tdd-aviso-preco-minicart.md), [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md) | Pending | |
| 3 | Checkout não segue sem preço | — | done: [tdd](../../tdds/tdd-checkout-sem-preco.md), [adr-0008](../../adrs/adr-0008-checkout-nao-avanca-sem-preco.md) | Pending | |
| 4 | Aviso no pagamento | #3 | done: [tdd](../../tdds/tdd-aviso-preco-pagamento.md), [adr-0009](../../adrs/adr-0009-aviso-cita-o-produto.md) | Pending | |

### Phase 1 — Frase na descoberta

**Goal:** A descoberta mostra a frase no lugar do preço indisponível.

**In:** PDP, prateleira, busca e a matriz de SKU aberta pela busca trocam o número pela frase quando `available` é `false`, e a compra fica desabilitada. O preço de lista fica vazio, como no minicart. O mock de desenvolvimento, `fsPriceMock`, passa a valer nessas ofertas além do carrinho. Fora de produção. Brinde continua preço 0 com `available` diferente de `false`.
**Out:** O aviso de preço mudado (#2). O checkout (#3, #4). Loading: [adr-0005](../../adrs/adr-0005-frase-na-descoberta.md), sem fase. Try again e Sign in, em Open Questions. `useOffer` e a primeira pintura estática: [adr-0006](../../adrs/adr-0006-frase-le-a-oferta-da-tela.md), sem fase. O mock cobre a validação local desses dois.

**Source:** [tdd-frase-preco-minicart](../../tdds/tdd-frase-preco-minicart.md) — `Key Flows > Frase na linha indisponível`. [adr-0002](../../adrs/adr-0002-brinde-nao-e-preco-indisponivel.md) — `Decision`. Protótipo [PR 6](https://github.com/vtex-prototypes/pricing-3p-protocol/pull/6) — `product-spec.md > ### US-02 — The price could not be resolved (PDP)`, `mvrs/mvr1-pdp-price-states/product-spec.md > ## 4. Behavior & states`.

**Docs:** `done`: [tdd](../../tdds/tdd-frase-preco-descoberta.md), [adr-0005](../../adrs/adr-0005-frase-na-descoberta.md), [adr-0006](../../adrs/adr-0006-frase-le-a-oferta-da-tela.md).

**Notes for the spec:** Empilhada em `preco-minicart-e-vitrine/p3-price-affecting-params`. Não espera merge. O minicart já mostra a frase. Esta fase não refaz essa linha. A conta beta que devolve `priceState` é o teste com backend, não uma fase. O mock é o teste sem essa conta.

### Phase 2 — Aviso no minicart

**Goal:** O minicart avisa quando o preço do carrinho difere do que a PDP mostrou.

**In:** A vitrine guarda no cliente o preço que a PDP mostrou. O minicart mostra o preço do carrinho e a frase `The price changed since the product page: from {previous} to {current}.` O checkout segue. O mock ganha o modo `pdp-divergence`, só fora de produção.
**Out:** O aviso no pagamento (#4). A frase de indisponível (#1). O carrinho do checkout não repete esta frase: [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md), sem fase.

**Source:** [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md) — `Decision`. A frase foi copiada de US-09 do protótipo [PR 6](https://github.com/vtex-prototypes/pricing-3p-protocol/pull/6). A superfície é o minicart.

**Docs:** `done`: [tdd](../../tdds/tdd-aviso-preco-minicart.md), [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md).

**Notes for the spec:** Depende da fase 1 porque estende o mesmo mock e lê o preço que o slot da descoberta mostrou. Não espera merge de outra stream.

### Phase 3 — Checkout não segue sem preço

**Goal:** O checkout não deixa seguir quando a linha está indisponível.

**In:** Continuar e fechar o pedido ficam desabilitados quando alguma linha tem `available: false`. A frase da linha permanece a do [PR 1728](https://github.com/vtex/vcs.checkout-ui/pull/1728). O totalizer não é recalculado. O checkout ganha um mock local com o modo `unavailable`, só fora de produção.
**Out:** O aviso no pagamento (#4). Refazer a frase da linha: [PR 1728](https://github.com/vtex/vcs.checkout-ui/pull/1728), sem fase. Loading: [adr-0008](../../adrs/adr-0008-checkout-nao-avanca-sem-preco.md), sem fase. O aviso da PDP no carrinho do checkout: [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md), sem fase. Try again e Sign in, em Open Questions.

**Source:** Protótipo [PR 6](https://github.com/vtex-prototypes/pricing-3p-protocol/pull/6) — `product-spec.md > US-12`. [PR 1728](https://github.com/vtex/vcs.checkout-ui/pull/1728) — a frase já está na linha. [adr-0008](../../adrs/adr-0008-checkout-nao-avanca-sem-preco.md) — `Decision`.

**Docs:** `done`: [tdd](../../tdds/tdd-checkout-sem-preco.md), [adr-0008](../../adrs/adr-0008-checkout-nao-avanca-sem-preco.md).

**Notes for the spec:** Repositório `vtex/vcs.checkout-ui`. Empilhada em `feat/cart-line-price-state`. Não espera merge da fase 1 nem da fase 2. Não reescreve a frase da linha.

### Phase 4 — Aviso no pagamento

**Goal:** O pagamento avisa o preço do produto que mudou desde o carrinho.

**In:** O checkout guarda o preço de venda que a própria tela de carrinho mostrou. Pagamento e revisão, antes de fechar, mostram o preço novo e a frase `The price of {product} changed since the cart: from {previous} to {current}.` A frase cita o produto, não o total do pedido. Fechar o pedido continua habilitado. A confirmação repete a frase debaixo do endereço. O mock ganha o modo `order-divergence`, só fora de produção.
**Out:** O aviso da PDP (#2). O bloqueio (#3). Recalcular o totalizer: [adr-0008](../../adrs/adr-0008-checkout-nao-avanca-sem-preco.md), sem fase. O aviso da PDP no carrinho do checkout: [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md), sem fase.

**Source:** [adr-0009](../../adrs/adr-0009-aviso-cita-o-produto.md) — `Decision`. Protótipo [PR 6](https://github.com/vtex-prototypes/pricing-3p-protocol/pull/6) — `product-spec.md > US-10`.

**Docs:** `done`: [tdd](../../tdds/tdd-aviso-preco-pagamento.md), [adr-0009](../../adrs/adr-0009-aviso-cita-o-produto.md).

**Notes for the spec:** Repositório `vtex/vcs.checkout-ui`. Empilhada na fase 3. Não lê a memória da vitrine. Não espera merge de stream A.

## Dependency Graph

```mermaid
flowchart LR
    1[Phase 1] --> 2[Phase 2]
    3[Phase 3] --> 4[Phase 4]
```

## Streams

- **Critical path**: 2 phases (#1 → #2, e #3 → #4)
- **Max parallelism**: 2 (widest wave: #1 e #3, depois #2 e #4)

Ruling: o checkout entra nesta entrega, em stream própria, porque o código é outro repositório. Dentro de cada stream a ordem é serial. Nenhuma fase espera merge da outra stream. Resposta de 2026-11-27. O carrinho do checkout não repete o aviso da PDP. Plan check, rodada 1.

| Stream | Phases, in order |
|---|---|
| A | #1, #2. Repositório `vtex/faststore` |
| B | #3, #4. Repositório `vtex/vcs.checkout-ui` |

## Delivery

- **Trunk faststore**: `dev`. Base da stack: `preco-minicart-e-vitrine/p3-price-affecting-params`
- **Trunk checkout**: `master`. Base da stack: `feat/cart-line-price-state`
- **PRs open as**: draft

Ruling: PRs novos saem como draft. Os PRs 3592, 3613, 3614 e 1728 já estão abertos e não são convertidos.

| Phase | Stream / stack | Branch | PR |
|---|---|---|---|
| #1 | A (bottom) | `preco-telas-e-mock/p1-frase-descoberta` | |
| #2 | A | `preco-telas-e-mock/p2-aviso-minicart` | |
| #3 | B (bottom) | `preco-telas-e-mock/p3-checkout-sem-preco` | |
| #4 | B | `preco-telas-e-mock/p4-aviso-pagamento` | |

## Carry-over Paths (reserved)

| Phase | Path |
|---|---|
| #1 | `carryover-phase-1.md` |
| #2 | `carryover-phase-2.md` |
| #3 | `carryover-phase-3.md` |
| #4 | `carryover-phase-4.md` |

## References

| Doc | Type | Why it matters here |
|---|---|---|
| [preco-minicart-e-vitrine](../preco-minicart-e-vitrine/roadmap.md) | Reference | O contrato de `priceState` já está nas fases 1 a 3. Esta entrega não refaz a API |
| [tdd-frase-preco-minicart](../../tdds/tdd-frase-preco-minicart.md) | Reference | A frase e o mock do minicart. A descoberta ainda está de fora |
| [adr-0001](../../adrs/adr-0001-contrato-do-price-state.md) | Binding | Sem origem, `available` é verdadeiro e `reasonKey` é nulo. `reasonKey` publicado segue `String` |
| [adr-0002](../../adrs/adr-0002-brinde-nao-e-preco-indisponivel.md) | Binding | Brinde é preço 0 com `available` diferente de `false` |
| [adr-0010](../../adrs/adr-0010-retry-de-preco-na-pdp.md) | Binding | Try again só na PDP, uma request por clique, 3 tentativas por SKU em 60 s |
| [adr-0011](../../adrs/adr-0011-retry-de-preco-tambem-no-minicart.md) | Binding | O Try again também vale no minicart, com a mesma regra de tentativas e chave própria por SKU |
| [sessão](../../brainstorms/preco-externo-storefront/session.md) | Reference | `useOffer` e o HTML estático ficam no preço default. O total do pedido continua o totalizer |
| [protótipo PR 6](https://github.com/vtex-prototypes/pricing-3p-protocol/pull/6) | Reference | Telas de `available: false` e os dois avisos de preço mudado. Último commit em 2026-11-13 |
| [checkout PR 1728](https://github.com/vtex/vcs.checkout-ui/pull/1728) | Reference | A frase já está na linha do checkout. O pedido não é bloqueado e não há aviso de mudança |

## Open Questions

Try again e Sign in estão desenhados no protótipo. O Try again entrou fora das fases 1 a 4, só na PDP, pelo [adr-0010](../../adrs/adr-0010-retry-de-preco-na-pdp.md), e depois no minicart, pelo [adr-0011](../../adrs/adr-0011-retry-de-preco-tambem-no-minicart.md). Sign in continua em Open Questions.

O Try again da PDP pede a oferta de novo, uma request por clique, com o botão desabilitado durante a request. Espera de 2 s e 4 s, limite de 3 tentativas por SKU em 60 s, estado em `sessionStorage` e bloqueio imediato em 429. O limite de requests fica no BFF e no upstream, por sessão e por IP. O frontend só evita cliques repetidos. Resposta de 2026-12-14. O botão simulado saiu do código nesta data.

O teste com a conta beta, ou com Intelligent Search e Checkout locais, não é fase. A loja aponta `api.workspace` para a conta que já manda `priceState`. Sem essa conta, o mock local é a validação.

## Plan Check

**Verdict:** Pass, rodada 3. Aceito em 2026-11-27. Status `Checked`.

### Findings

| Round | Dimension | Where | Finding | Route |
|---|---|---|---|---|
| 1 | Necessity | Fase "Aviso no carrinho do checkout" | A mesma cadeia da fase 2, e o checkout não lê a memória da vitrine | Simplificação adotada. Fase removida. O pagamento virou a fase 4 |
| 1 | Coverage | Fase 1 In | A matriz de SKU estava só no TDD | Corrigido. Entrou no In |
| 1 | Consistency | Sessão | As telas e o mock não estavam num thread fechado | Corrigido. Thread `Telas e mock local` fechado em 2026-11-27 |
| 2 | Consistency | Fases 3 e 4 Source | A seção inteira de comportamento do MVR2 inclui o ST-9 | Corrigido. As fontes passaram a citar US-12 e US-10. O ST-9 ficou no Out, dono [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md) |
| 2 | Boundary | Fases 1 e 3 Out | Loading não nomeava ADR | Corrigido. [adr-0005](../../adrs/adr-0005-frase-na-descoberta.md) e [adr-0008](../../adrs/adr-0008-checkout-nao-avanca-sem-preco.md) |
| 3 | Consistency | Fase 1 Source | `product-spec.md > ## 4. Behavior & states` inclui o ST-9 | Corrigido depois da rodada 3, sem novo checker. A fonte da fase 1 passou a citar US-02 e o MVR1. O ST-9 está na seção 4 do spec raiz, linha da tabela de estados, e não está no MVR1 |

Checker A, rodada 3: cobertura, gates e necessidade limpos. Checker B, rodada 3: boundary, grafo, verificabilidade e loop-readiness limpos.

### Simplifications

O carrinho do checkout não repete o aviso da PDP. A cadeia até a necessidade: quem vê o preço mudar lê os dois valores na tela que viu os dois. O minicart viu o preço da PDP e o preço do carrinho. O pagamento viu o preço que a própria tela de carrinho do checkout mostrou e o preço novo. Escrever o preço anterior no orderForm ou no `priceState` contradiz o [adr-0007](../../adrs/adr-0007-preco-anterior-fica-no-cliente.md).

### Pre-decisions for the loop

- PRs novos saem como draft. Os PRs 3592, 3613, 3614 e 1728 não são convertidos. Resposta de 2026-11-27.
- Nenhuma fase espera merge da outra stream. Resposta de 2026-11-27.
- Trunk faststore `dev`, base `preco-minicart-e-vitrine/p3-price-affecting-params`. Trunk checkout `master`, base `feat/cart-line-price-state`.
- Teste do checkout: `corepack yarn test`.

### Advisory

US-02 e US-12 pedem Try again. O botão continua em Open Questions, como no thread fechado.
