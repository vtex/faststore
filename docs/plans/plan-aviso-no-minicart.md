# Aviso no minicart

> **Status**: Reviewed
> **Roadmap**: preco-telas-e-mock #2
> **Branch**: preco-telas-e-mock/p2-aviso-minicart
> **PR**: —
> **Last updated**: 2026-12-01

## Goal

O minicart avisa quando o preço do carrinho difere do que a PDP mostrou.

## Success Criteria

| # | Criterion | Traces to |
|---|---|---|
| C1 | Quando o slot da PDP mostra um preço de venda numérico, a memória do cliente guarda esse número para o SKU. Quando o slot mostra a frase de indisponível, a memória fica sem número para esse SKU. Recarregar a aba esvazia a memória | Roadmap fase 2 In; [tdd-aviso-preco-minicart](../tdds/tdd-aviso-preco-minicart.md) `Key Flows > Preço lembrado`; [adr-0007](../adrs/adr-0007-preco-anterior-fica-no-cliente.md) `Decision` e `Consequences`; [adr-0006](../adrs/adr-0006-frase-le-a-oferta-da-tela.md) `Consequences` |
| C2 | A linha do minicart continua mostrando o preço de venda do carrinho. A frase `The price changed since the product page: from {previous} to {current}.` aparece só quando os dois valores são números e diferem. Números iguais, ou a falta de um deles, deixam a linha sem essa frase | Roadmap fase 2 In; [tdd-aviso-preco-minicart](../tdds/tdd-aviso-preco-minicart.md) `Key Flows > Aviso no minicart`; [adr-0007](../adrs/adr-0007-preco-anterior-fica-no-cliente.md) `Decision` |
| C3 | Com esse aviso na tela, o botão de checkout continua habilitado. `useCheckoutButton` segue desabilitando só enquanto o carrinho valida | Roadmap fase 2 In; [tdd-aviso-preco-minicart](../tdds/tdd-aviso-preco-minicart.md) `Interfaces`; [adr-0007](../adrs/adr-0007-preco-anterior-fica-no-cliente.md) `Decision` |
| C4 | O preço anterior não entra no payload de `validateCart` e não vira campo de `priceState` | [adr-0007](../adrs/adr-0007-preco-anterior-fica-no-cliente.md) `Decision`; roadmap fase 2 Out |
| C5 | Fora de produção, `fsPriceMock` em `pdp-divergence` faz o preço lembrado diferir do preço de venda da linha por 1, e a linha conserva `price` e `priceState`. Em produção e sem `window`, `readPriceMock` devolve `null` | Roadmap fase 2 In; [tdd-aviso-preco-minicart](../tdds/tdd-aviso-preco-minicart.md) `Key Flows > Mock pdp-divergence` |

## Recon

| Area | Finding |
|---|---|
| `packages/core/src/components/ui/ProductDetails/ProductDetailsSettings.tsx` | O slot usa `presentDiscoveryOffer` e passa `sellingPrice` a `ProductPrice`. `sellingPrice` é `presented.spotWithTaxes` com `usePriceWithTaxes`, senão `presented.spot`. O caller manda `price * unitMultiplier` e `priceWithTaxes * unitMultiplier`. Fora de estoque não renderiza o preço. `isValidating` mostra o skeleton. `product.sku` é o SKU da variante |
| `packages/core/src/sdk/cart/discoveryPrice.ts` | `presentDiscoveryOffer` devolve o spot do caller, exceto em `gift` e `priced`, que trocam o número. `canBuy` é `priceState?.available !== false`. O plano da fase 1 registra que a fase 2 lê esse número. Não há `carryover-phase-1.md` |
| `packages/core/src/components/cart/CartItem/CartItem.tsx` | A linha formata `item.price` ou `item.priceWithTaxes` com `formatCartLinePrice`. O `value` do preço não multiplica por `unitMultiplier`. O SKU visível é `item.itemOffered.sku` |
| `packages/components/src/molecules/CartItem/CartItem.tsx` | O preço fica em `data-fs-cart-item-actions`, ao lado do `QuantitySelector`. Não há prop para um aviso |
| `packages/ui/src/components/molecules/CartItem/styles.scss` | `[data-fs-cart-item-actions]` é uma faixa flex de largura 100%. `[data-fs-cart-item='unavailable']` esconde essa faixa |
| `packages/core/src/sdk/cart/priceMock.ts` | `PriceMockName` é `missing`, `unavailable`, `gift`, `priced`. `readPriceMock` devolve `null` com `NODE_ENV=production` e sem `window`. O ramo final de `applyOne` trata qualquer outro nome como `priced` |
| `packages/core/src/components/cart/PriceMockSwitch/PriceMockSwitch.tsx` | O switch grava `fsPriceMock` e recarrega. Os quatro modos já estão nas opções. `pdp-divergence` não entra |
| `packages/core/src/sdk/cart/index.ts` | `validateCart` manda `price`, `listPrice`, `seller`, `quantity`, `priceToken` e `itemOffered`. O preço anterior não está nesse objeto. `useCart` separa brindes com `isGift` antes da lista de `items` |
| `packages/core/src/sdk/cart/useCheckoutButton.ts` | `disabled` é `isValidating`. O clique chama `redirectToCheckout` |
| `packages/core/src/components/cart/CartSidebar/CartSidebar.tsx` | O botão espalha `btnProps` de `useCheckoutButton`. Itens vão para `CartItem`. Brindes vão para `Gift` |
| `packages/core/src/components/ui/Gift/Gift.tsx` | O brinde formata `item.price` e não tem a frase de mudança |
| `packages/core/src/sdk/cart/priceLine.ts` | `isGift` é `price === 0` com `available` diferente de `false`. `formatCartLinePrice` troca o número pela frase de indisponível quando `available === false` |
| `packages/api/src/platforms/vtex/typeDefs/offer.graphql` | `StoreOfferPriceState` tem `available`, `reasonKey` e `priceAffectingParams`. Não tem preço anterior |
| `packages/core/src/sdk/product/useFormattedPrice.ts` | `useFormattedPrice` é hook e recebe `number`. A frase precisa dos dois valores já formatados |
| `docs/brainstorms/preco-externo-storefront/session.md` | Thread `Telas e mock local` fechado: o minicart avisa os dois preços; o carrinho do checkout não repete o aviso; Try again e Sign in ficam de fora |
| `docs/knowledge/frase-do-preco-fica-na-vitrine.md` | A frase fica na vitrine. Esta fase escreve a frase no cliente |
| `docs/knowledge/checkout-ui-fora-do-caminho-critico.md` | O checkout não trava esta fase. O repositório desta fase é o faststore |

## Approach

A PDP grava, num `Map` de módulo, o `sellingPrice` que `ProductDetailsSettings` já passa ao slot, chaveado por `product.sku`. O efeito roda no cliente. A frase de indisponível apaga a chave. Fora de estoque e a validação da PDP não gravam e não apagam. O minicart lê essa chave para `item.itemOffered.sku` e compara com o número que `CartItem` já mostra. Os dois números diferem: a linha mantém o preço e ganha a frase do adr-0007, com os dois valores passados por `useFormattedPrice`. `pdp-divergence` entra em `PriceMockName`. `applyOne` devolve o item igual. `previousShownPrice` devolve o preço da linha mais 1 nesse modo. `useCheckoutButton`, o objeto enviado a `validateCart` e `StoreOfferPriceState` permanecem como estão.

## Steps

- [x] **1. Modo `pdp-divergence`** — em `packages/core/src/sdk/cart/priceMock.ts`, acrescentar `'pdp-divergence'` a `PriceMockName` e a `readPriceMock`. Em `applyOne`, esse modo devolve o mesmo item, com o mesmo `price`, `priceWithTaxes` e `priceState`, antes do ramo que hoje trata o resto como `priced`. Em `PriceMockSwitch.tsx`, acrescentar a opção `['pdp-divergence', 'PDP ≠ carrinho']` no mesmo clique que grava `fsPriceMock` e recarrega. O teste `packages/core/test/sdk/cart/priceMock.test.ts` espera o item intacto com `applyPriceMock([item], 'pdp-divergence')`. O mesmo arquivo lê `PriceMockSwitch.tsx` e exige a string `pdp-divergence`.
  **Verify:** `pnpm --filter @faststore/core test -- test/sdk/cart/priceMock.test.ts` — passou em 2026-11-30 (7 testes). O `--` do pnpm faz o Vitest 4 ignorar o filtro; `vitest run test/sdk/cart/priceMock.test.ts` fecha em 0.
  **Commit:** 1d27365c9b26b02723629e51665c782eba2aa224
- [x] **2. Memória do preço mostrado** — criar `packages/core/src/sdk/cart/shownPrice.ts`. `rememberShownPrice(sku, price)` grava o número ou, com `null`, apaga o SKU. `clearShownPrices()` zera o mapa. `previousShownPrice(sku, linePrice, mock = readPriceMock())` devolve `linePrice + 1` quando `mock === 'pdp-divergence'` e, nos outros modos, o número do mapa ou `undefined`. `priceChangeNotice(previous, current, format)` devolve `null` quando falta um número ou quando `previous === current`. Nos demais casos devolve `The price changed since the product page: from {previous} to {current}.` com os dois valores já formatados. O módulo não chama `localStorage` nem `sessionStorage`. O teste `packages/core/test/sdk/cart/shownPrice.test.ts` cobre gravar, apagar, igualdade, ausência, a frase com `format` de prefixo `R$`, o delta 1 mesmo quando o mapa tem o preço da linha, e `readPriceMock()` `null` com `NODE_ENV=production` e com `window` ausente mesmo que o storage tenha `pdp-divergence`. O `beforeEach` chama `clearShownPrices()`. O teste lê o fonte e exige a ausência de `localStorage` e `sessionStorage`.
  **Verify:** `pnpm --filter @faststore/core test -- test/sdk/cart/shownPrice.test.ts` — passou em 2026-11-30 (10 testes). O `--` do pnpm faz o Vitest 4 ignorar o filtro; `vitest run test/sdk/cart/shownPrice.test.ts` fecha em 0.
  **Commit:** f7b2c4416e463f1d3944cb7b87af96226f9e22bf
- [x] **3. PDP grava o número do slot** — em `ProductDetailsSettings.tsx`, um `useEffect` chama `rememberShownPrice`. Com `outOfStock` ou `isValidating`, o efeito retorna sem gravar e sem apagar. Com `presented.canBuy` falso, grava `null` para `sku`. Com `canBuy` verdadeiro, grava `sellingPrice`. Prateleira, busca e matriz não chamam `rememberShownPrice`. Estender `packages/core/test/components/product/ProductDetailsSettings.browser.test.tsx`: o produto default, indisponível, deixa `sku-1` sem número mesmo que o teste tenha gravado 10 antes; preço 10 disponível com `unitMultiplier` 1 grava 10; `usePriceWithTaxes` grava `priceWithTaxes`; `unitMultiplier` 2 com preço 10 grava 20; fora de estoque conserva um 10 já gravado; `isValidating` conserva um 10 já gravado. O `beforeEach` chama `clearShownPrices()`.
  **Verify:** `pnpm --filter @faststore/core test -- test/components/product/ProductDetailsSettings.browser.test.tsx` — passou em 2026-11-30 (10 testes). O `--` do pnpm faz o Vitest 4 ignorar o filtro; `vitest run test/components/product/ProductDetailsSettings.browser.test.tsx` fecha em 0.
  **Commit:** 74cf393932067b9a3bc5837ad3fcf44ea8ec8cce
- [x] **4. Frase na linha** — em `packages/components/src/molecules/CartItem/CartItem.tsx`, acrescentar `notice?: ReactNode`. Com notice, renderizar depois de `data-fs-cart-item-actions` um elemento `data-fs-cart-item-price-notice`. Sem notice, o atributo não aparece. Em `packages/ui/src/components/molecules/CartItem/styles.scss`, esse atributo ocupa a largura toda, com padding lateral `var(--fs-cart-item-padding)`, fonte `var(--fs-text-size-legend)` e cor `var(--fs-color-text)`. Em `packages/core/src/components/cart/CartItem/CartItem.tsx`, o preço comparado é o `price` que já vai para `ProductPrice`. Os dois `useFormattedPrice` rodam em todo render: o atual formata `price`, e o anterior formata `previous ?? price`. Com `priceState?.available === false`, a notice fica `undefined`. Com `available` diferente de `false`, `previousShownPrice(item.itemOffered.sku, price)` entra em `priceChangeNotice`. O formatter do preço continua `formatCartLinePrice`. O teste `packages/components/test/molecules/CartItem/CartItem.test.tsx` renderiza a notice e a ausência dela. O teste `packages/core/test/components/cart/CartItem.browser.test.tsx` mocka `useFormattedPrice` como ``R$ ${price}``, `useSession`, `useRemoveButton` e `cartStore`. O item traz `id`, `quantity`, `price` 12, `priceWithTaxes` 12, `listPrice` 12, `listPriceWithTaxes` 12, `seller.identifier`, `itemOffered.sku` `sku-1`, `itemOffered.unitMultiplier` 1, `itemOffered.image[0]`, `itemOffered.brand`, `itemOffered.isVariantOf.name` e `itemOffered.isVariantOf.skuVariants.activeVariations` como objeto. Cobre a frase `from R$ 10 to R$ 12` com a memória em 10 e o `data-testid="price"` ainda com `R$ 12`; a ausência da frase quando a memória também é 12; a ausência quando não há memória; a ausência quando `available` é `false`, mesmo com memória 10, e a frase de login no lugar do número. O `beforeEach` chama `clearShownPrices()`.
  **Verify:** `pnpm --filter @faststore/components test -- test/molecules/CartItem/CartItem.test.tsx && pnpm --filter @faststore/core test -- test/components/cart/CartItem.browser.test.tsx` — passou em 2026-11-30 (2 testes no components, 4 no core). O `--` do pnpm faz o Vitest 4 ignorar o filtro; `vitest run` nesses dois arquivos fecha em 0.
  **Commit:** c5e1784bcb2a931ed829890960628beb32f9144d
- [x] **5. Checkout e payload** — `useCheckoutButton.ts`, o objeto `acceptedOffer` em `packages/core/src/sdk/cart/index.ts`, `CartSidebar.tsx`, `Gift.tsx` e `StoreOfferPriceState` em `packages/api/src/platforms/vtex/typeDefs/offer.graphql` ficam sem preço anterior. O teste `packages/core/test/sdk/cart/shownPriceBoundary.test.ts` lê esses arquivos. Exige `disabled: isValidating` em `useCheckoutButton.ts`, `{...btnProps}` em `CartSidebar.tsx`, e as chaves `price`, `listPrice`, `seller`, `quantity`, `priceToken` e `itemOffered` no retorno de `acceptedOffer`. Exige que `rememberShownPrice` apareça em `ProductDetailsSettings.tsx` e não apareça em `ProductCard.tsx`, `SearchProductItem.tsx`, `packages/core/src/components/ui/SKUMatrix/SKUMatrixSidebar.tsx` nem `Gift.tsx`. Exige que `shownPrice`, `previousShownPrice`, `rememberShownPrice` e `priceChangeNotice` não apareçam em `index.ts`, `useCheckoutButton.ts`, `CartSidebar.tsx`, `Gift.tsx` nem em `offer.graphql`.
  **Verify:** `pnpm --filter @faststore/core test -- test/sdk/cart/shownPriceBoundary.test.ts` — passou em 2026-11-30 (4 testes). O `--` do pnpm faz o Vitest 4 ignorar o filtro; `vitest run test/sdk/cart/shownPriceBoundary.test.ts` fecha em 0.
  **Commit:** 9036e9953ed7597d09e835a399901447d0f15f9b

## Verification

- **C1** — `pnpm --filter @faststore/core test -- test/sdk/cart/shownPrice.test.ts test/components/product/ProductDetailsSettings.browser.test.tsx` — passou em 2026-11-30 (10 e 10 testes, dentro da suíte do core)
- **C2** — `pnpm --filter @faststore/core test -- test/components/cart/CartItem.browser.test.tsx` e `pnpm --filter @faststore/components test -- test/molecules/CartItem/CartItem.test.tsx` — passou em 2026-11-30 (4 testes no core, 2 no components)
- **C3** — `pnpm --filter @faststore/core test -- test/sdk/cart/shownPriceBoundary.test.ts` — passou em 2026-11-30 (4 testes)
- **C4** — `pnpm --filter @faststore/core test -- test/sdk/cart/shownPriceBoundary.test.ts` — passou em 2026-11-30 (4 testes)
- **C5** — `pnpm --filter @faststore/core test -- test/sdk/cart/priceMock.test.ts test/sdk/cart/shownPrice.test.ts` — passou em 2026-11-30 (7 e 10 testes, dentro da suíte do core)
- **Suíte** — `pnpm --filter @faststore/core test` e `pnpm --filter @faststore/components test` — passou em 2026-11-30 (core: 160 arquivos, 1347 testes; components: 8 arquivos, 74 testes)

## Rulings

- O roadmap fica sem edição neste tick — a instrução do worker trava `roadmap.md` — o status da fase não espelha `Built` até o sync.
- O `--` do pnpm faz o Vitest 4 ignorar o filtro de arquivo — a suíte inteira roda no lugar do arquivo — o contrato de cada Step é o `vitest run` daquele arquivo, e a suíte fechou em 0.
- O teste de browser da linha mocka `next/image` — o `Image` do core não renderiza no jsdom sem esse mock, o mesmo caminho dos testes da busca e do card — o mock não muda a frase nem o preço.
- A memória é um `Map` de módulo, chaveado só pelo SKU — `sessionStorage` sobrevive ao reload, e a consequência do adr-0007 é perder o preço ao recarregar a aba — um reload não mostra a frase.
- O número gravado é o `sellingPrice` do slot, já com `unitMultiplier` e com o eixo de imposto da PDP — o adr-0006 manda ler o preço que o slot mostrou, e o minicart compara com o número que a linha já renderiza, sem multiplicar — um `unitMultiplier` diferente de 1, ou um `usePriceWithTaxes` diferente entre as seções, pode mostrar a frase sem o backend ter mudado o preço.
- Fora de estoque e `isValidating` não apagam a chave — o TDD só manda deixar de guardar número quando o slot mostra a frase de indisponível — um preço lembrado antes do estoque acabar continua na aba.
- `pdp-divergence` soma 1 ao preço da linha na leitura e não grava esse 1 no mapa — o switch recarrega a página e o mapa morre no reload — a primeira pintura do minicart já mostra a frase, e o item do carrinho não muda.
- A frase é o literal do adr-0007, fora de `priceMessages` — o In da fase fixa a sentença em inglês — a loja não traduz essa frase nesta fase.
- O brinde continua em `Gift`, sem esta frase — `useCart` tira da lista de `CartItem` a linha com preço 0 e `available` diferente de `false` — uma queda até 0 classificada como brinde não mostra o aviso.
- Dois sellers do mesmo SKU compartilham uma chave — o modelo do TDD é SKU para um número — o preço lembrado de um seller vale para o outro.
- Com o mock ligado, o HTML do servidor pode divergir do cliente — `readPriceMock` no servidor devolve `null` — o desvio fica fora de produção, como na fase 1.

## Risks & Open Questions

Um `unitMultiplier` diferente de 1 faz a PDP mostrar o preço já multiplicado e o minicart mostrar o preço da linha sem esse fator. A frase compara esses dois números.

Uma linha que o carrinho classifica como brinde sai de `CartItem`. O aviso não aparece nessa linha.

A primeira pintura da PDP pode gravar o número estático. Quando a `ClientProductQuery` volta, o efeito grava o número novo do slot.

Não há `carryover-phase-1.md`. A stream B não bloqueia esta fase. O carrinho do checkout fica em `vtex/vcs.checkout-ui` e não entra neste plano.

Nenhuma pergunta aberta.

## References

| Doc | Type | Why it matters here |
|---|---|---|
| [adr-0007](../adrs/adr-0007-preco-anterior-fica-no-cliente.md) | Binding (ADR) | O preço anterior fica no cliente, a frase tem os dois valores, o checkout segue, e o número não entra no orderForm nem no `priceState` |
| [adr-0006](../adrs/adr-0006-frase-le-a-oferta-da-tela.md) | Binding (ADR) | O aviso lê o preço que o slot da PDP mostrou |
| [adr-0001](../adrs/adr-0001-contrato-do-price-state.md) | Binding (ADR) | `priceState` continua `available` e `reasonKey`. Esta fase não acrescenta campo |
| [adr-0002](../adrs/adr-0002-brinde-nao-e-preco-indisponivel.md) | Binding (ADR) | Preço 0 com `available` diferente de `false` continua brinde e sai da lista de `CartItem` |
| [tdd-aviso-preco-minicart](../tdds/tdd-aviso-preco-minicart.md) | Reference | Memória por SKU, frase, checkout habilitado e modo `pdp-divergence` |
| [tdd-frase-preco-descoberta](../tdds/tdd-frase-preco-descoberta.md) | Reference | O slot da PDP e a frase de indisponível, que apaga o número lembrado |
| [plan-frase-na-descoberta](plan-frase-na-descoberta.md) | Reference | O número que `presentDiscoveryOffer` devolve é o preço que esta fase lê |
| [frase-do-preco-fica-na-vitrine](../knowledge/frase-do-preco-fica-na-vitrine.md) | Reference | A frase fica na vitrine |
| [checkout-ui-fora-do-caminho-critico](../knowledge/checkout-ui-fora-do-caminho-critico.md) | Reference | O checkout não bloqueia a vitrine |
| [sessão](../brainstorms/preco-externo-storefront/session.md) | Reference | Thread `Telas e mock local`. O carrinho do checkout não repete o aviso. Try again e Sign in ficam de fora |
| [roadmap](../roadmaps/preco-telas-e-mock/roadmap.md) | Roadmap (Phase #2) | Branch `preco-telas-e-mock/p2-aviso-minicart`, base `preco-telas-e-mock/p1-frase-descoberta`. Carry-over reservado em `carryover-phase-2.md` |

## Smell Review

O código revisto termina em `88846b7b01474ee7e47c08bc6e413ea70d33b315`. O commit que só grava esta seção fica de fora. O plano permanece Built.

Complexidade ciclomática estimada: o Biome não mede esse número e `lizard` não está instalado. A conta parte de 1 e soma `if`, `for`, `catch`, `&&`, `||`, `??` e ternário. `?.` fica de fora. O teto é 10. Funções aninhadas entram na própria linha. Os dois ajustes desta rodada não acrescentam ramo.

| Função | CC estimada |
| --- | --- |
| `rememberShownPrice` | 2 |
| `clearShownPrices` | 1 |
| `previousShownPrice` | 2 |
| `priceChangeNotice` | 4 |
| `isPriceMockName` | 1 |
| comparação de `isPriceMockName` | 1 |
| `readPriceMock` | 4 |
| `applyOne` | 7 |
| mapa das opções do mock | 1 |
| `CartItem` (components) | 5 |
| `CartItem` (core) | 8 |
| formatador da frase | 2 |
| `ProductDetailsSettings` | 13 |
| efeito do preço lembrado | 4 |

`applyOne` estava em 6 e o `if` de `pdp-divergence` leva a 7. `applyPriceMock` e os dois componentes do switch seguem com o corpo anterior.

| Cheiro | Onde | Lente | Desfecho |
| --- | --- | --- | --- |
| O indisponível era lido duas vezes na linha, uma para o preço anterior e outra para calar a frase | `packages/core/src/components/cart/CartItem/CartItem.tsx` | DRY | Ajustado em `292603820eeea727cf45c819584e278f4dac23b5` |
| A lista de nomes do mock estava no tipo, no guarda de `readPriceMock` e nas opções do switch | `PRICE_MOCK_NAMES` em `packages/core/src/sdk/cart/priceMock.ts` | DRY | Ajustado em `8b021ae7683db7402f7cb76ca4a5e69e96bb4bf7` |
| Fonte e cor do aviso usavam o token global direto. A folha do CartItem mapeia fonte e cor em token local | `packages/ui/src/components/molecules/CartItem/styles.scss` | regras escritas | Ajustado em `d07ea5d62cd67a85614ce6e196d3839f25892bb8` |
| `MockableCartItem` reescrevia o objeto `priceState` que `CartPriceLine` já define | `packages/core/src/sdk/cart/priceMock.ts` | DRY | Ajustado em `88846b7b01474ee7e47c08bc6e413ea70d33b315` |
| `ProductDetailsSettings` está em 13 | `packages/core/src/components/ui/ProductDetails/ProductDetailsSettings.tsx` | complexidade | Aceito |

### Avisos

`ProductDetailsSettings` está em 13 — a PDP junta estoque, validação, imposto, quantidade, seletores e o botão — o preço lembrado ficou num efeito à parte, com CC 4 — vale repartir o componente quando um desses ramos da própria tela mudar.

### Sugestões

- A linha nova lê `item.priceState?.available === false`. O mesmo predicado está em `lineTotal`, `lineTotalWithTaxes`, `subtotalAmount` e `formatCartLinePrice`, em `packages/core/src/sdk/cart/priceLine.ts`. Um nome ao lado de `isGift` serviria aos dois. Essas quatro funções ficam fora deste diff: o aviso deixa de comparar, e a frase de login continua em `formatCartLinePrice`.
- `packages/core/src/components/cart/CartItem/CartItem.tsx` passa `variant !== 'listing'` para `formatCartLinePrice`, com as mensagens da seção. `discoveryPriceText` fixa as mensagens default. Um helper único tiraria `priceMessages`.
- `AGENTS.md` should gain a cyclomatic complexity ceiling. `biome.json` não define teto; esta revisão usou 10.

Os mesmos testes passaram depois dos ajustes, em 2026-11-30. A suíte antes dos ajustes foi a mesma. O `pnpm` desta rodada rodou com `--pm-on-fail=ignore --config.verify-deps-before-run=false`.

- Antes dos ajustes — `pnpm --filter @faststore/core test` — pass, 160 arquivos, 1347 testes. `pnpm --filter @faststore/components test` — pass, 8 arquivos, 74 testes
- Depois dos tokens — `stylelint` em `CartItem/styles.scss` — pass. `vitest run test/molecules/CartItem/CartItem.test.tsx` — pass, 1 arquivo, 2 testes
- Depois do tipo — `vitest run` em `priceMock.test.ts`, `shownPrice.test.ts` e `discoveryPrice.test.ts` — pass, 3 arquivos, 30 testes
- Suíte — `pnpm --filter @faststore/core test` — pass, 160 arquivos, 1347 testes. `pnpm --filter @faststore/components test` — pass, 8 arquivos, 74 testes

C1 a C5 estão dentro dessas suítes: `shownPrice.test.ts` (10), `ProductDetailsSettings.browser.test.tsx` (10), `CartItem.browser.test.tsx` (4), `CartItem.test.tsx` (2), `shownPriceBoundary.test.ts` (4) e `priceMock.test.ts` (7).

## Review

> **Verdict**: Approve
> **Date**: 2026-12-01
> **Commit reviewed**: `3ee7d3b018abc75029eb2f793d408b974e981e35`

Achados bloqueantes: 0. Advisory: 0.

| # | Check | Onde | Contrato | Achado | Severidade |
| --- | --- | --- | --- | --- | --- |

Os commits da fase, de `0aa6da425` a `3ee7d3b01`, fecham os quatro checks. A revisão lê o intervalo `preco-telas-e-mock/p1-frase-descoberta..3ee7d3b01`. Os passos 1 a 5 estão em `1d27365c9`, `f7b2c4416`, `74cf39393`, `c5e1784bc` e `9036e9953`. `292603820` deixa o aviso calar quando o número anterior falta; `priceChangeNotice` devolve `null` e a notice segue `undefined`. `8b021ae76` lista os nomes do mock uma vez, no tipo, no guarda e no switch. `d07ea5d62` aponta fonte e cor do aviso para tokens locais que resolvem em `--fs-text-size-legend` e `--fs-color-text`. `88846b7b0` usa `CartPriceLine['priceState']` no mock, o mesmo formato de antes. Os quatro mudam estrutura. O comportamento fica o mesmo. As rulings ficam de pé.

`rememberShownPrice` grava o número no `Map` do módulo. Com `null`, apaga o SKU. `clearShownPrices` esvazia o mapa. O fonte de `shownPrice.ts` fica sem `localStorage` e sem `sessionStorage`. Recarregar a aba cria outro módulo e o mapa nasce vazio.

O efeito da PDP, com estoque e fora da validação, grava `sellingPrice` quando `presented.canBuy` é verdadeiro e grava `null` quando é falso. `sellingPrice` é o `value` do slot: `presented.spot` ou `presented.spotWithTaxes`, já com `unitMultiplier`. Fora de estoque e `isValidating` retornam sem gravar e sem apagar. Prateleira, busca, matriz e brinde ficam sem `rememberShownPrice`.

A linha mostra `price`, ou `priceWithTaxes`, em `ProductPrice` e formata com `formatCartLinePrice`. A frase sai de `priceChangeNotice` quando os dois números existem e diferem, no literal do adr-0007, com os dois valores de `useFormattedPrice`. Com `available === false`, `previous` fica `undefined`, o elemento `data-fs-cart-item-price-notice` fica de fora e o preço da linha segue a frase de login ou `Calculating`. Sem notice, o atributo fica de fora. O aviso fica depois de `data-fs-cart-item-actions`, com largura 100%, padding `var(--fs-cart-item-padding)`, fonte e cor pelos tokens locais do CartItem.

`useCheckoutButton` devolve `disabled: isValidating`. `CartSidebar` espalha `{...btnProps}` e só monta `CartItem` com o minicart aberto. `acceptedOffer` manda `price`, `listPrice`, `seller`, `quantity`, `priceToken` e `itemOffered`. `StoreOfferPriceState` segue `available`, `reasonKey` e `priceAffectingParams`. `index.ts`, `useCheckoutButton.ts`, `CartSidebar.tsx`, `Gift.tsx` e `offer.graphql` ficam sem `shownPrice`, `previousShownPrice`, `rememberShownPrice` e `priceChangeNotice`.

`pdp-divergence` entra em `PRICE_MOCK_NAMES` e no switch, no mesmo clique que grava `fsPriceMock` e recarrega. `applyOne` devolve o item igual. `previousShownPrice` devolve o preço da linha mais 1 nesse modo, mesmo com o mapa preenchido. `readPriceMock` devolve `null` com `NODE_ENV=production` e sem `window`. `useCart` aplica o mock na lista exibida e separa brindes com `isGift` antes de `CartItem`. `Gift` fica sem esta frase.

ADR-0007: o preço anterior fica no `Map` do cliente, a frase tem os dois valores, o checkout segue, e o número fica fora do payload e do `priceState`. ADR-0006: o aviso grava o `sellingPrice` do slot. `useOffer` e a query estática ficam fora deste diff. ADR-0001: `priceState` segue sem campo novo. ADR-0002: preço 0 com `available` diferente de `false` continua brinde e sai da lista de `CartItem`. O diff fica dentro do In da fase.

Os testes novos afirmam o número gravado, a frase, o preço da linha, o botão e o payload. Nenhum está skipped. O valor esperado está escrito no teste. O `readFileSync` falha se `pdp-divergence` sair do switch, se `shownPrice.ts` citar storage, se `rememberShownPrice` sair da PDP ou entrar no card, na busca, na matriz ou no brinde, ou se os nomes da memória entrarem no payload, no checkout ou no `priceState`.

C1 a C5 reexecutados nesta review, em 2026-12-01, em `faststore-telas-a2`:

- C1 — `vitest run` em `shownPrice.test.ts` (10) e `ProductDetailsSettings.browser.test.tsx` (10) — pass
- C2 — `vitest run` em `CartItem.browser.test.tsx` (4) e `CartItem.test.tsx` (2) — pass
- C3 — `vitest run` em `shownPriceBoundary.test.ts` (4) — pass
- C4 — `vitest run` em `shownPriceBoundary.test.ts` (4) — pass
- C5 — `vitest run` em `priceMock.test.ts` (7) e `shownPrice.test.ts` (10) — pass
- Suíte — `pnpm --filter @faststore/core test` — pass, 160 arquivos, 1347 testes. `pnpm --filter @faststore/components test` — pass, 8 arquivos, 74 testes

## Walkthrough

1. Em `faststore-telas-a2`, na branch `preco-telas-e-mock/p2-aviso-minicart`, rode em `packages/core` `pnpm exec vitest run test/sdk/cart/shownPrice.test.ts test/components/product/ProductDetailsSettings.browser.test.tsx`. Gravar 10 e ler devolve 10. Gravar `null` ou chamar `clearShownPrices` devolve `undefined`. Números iguais, ou um ausente, devolvem frase `null`. A frase com prefixo `R$` é `The price changed since the product page: from R$ 10 to R$ 12.`. O fonte de `shownPrice.ts` fica sem `localStorage` e sem `sessionStorage`. No browser, o produto default indisponível apaga o 10 de `sku-1`. Preço 10 disponível grava 10. Com imposto grava 12. Com `unitMultiplier` 2 grava 20. Fora de estoque e `isValidating` conservam o 10. (C1)
2. Rode `pnpm exec vitest run test/components/cart/CartItem.browser.test.tsx`. Com a memória em 10, a frase `from R$ 10 to R$ 12` aparece e `data-testid="price"` segue `R$ 12`. Memória 12, memória vazia, ou `available: false`, ficam sem a frase. No indisponível, o preço mostra `Sign in to see the price`. (C2)
3. Em `packages/components`, rode `pnpm exec vitest run test/molecules/CartItem/CartItem.test.tsx`. Com notice, `data-fs-cart-item-price-notice` vem depois de `data-fs-cart-item-actions` e traz a frase. Sem notice, o atributo fica de fora. (C2)
4. Em `packages/core`, rode `pnpm exec vitest run test/sdk/cart/shownPriceBoundary.test.ts`. `useCheckoutButton.ts` tem `disabled: isValidating` e `CartSidebar.tsx` espalha `{...btnProps}`. O retorno de `acceptedOffer` traz `price`, `listPrice`, `seller`, `quantity`, `priceToken` e `itemOffered`. `rememberShownPrice` aparece em `ProductDetailsSettings.tsx` e fica de fora de `ProductCard.tsx`, `SearchProductItem.tsx`, `SKUMatrixSidebar.tsx` e `Gift.tsx`. Os nomes da memória ficam de fora de `index.ts`, `useCheckoutButton.ts`, `CartSidebar.tsx`, `Gift.tsx` e `offer.graphql`. (C3, C4)
5. Rode `pnpm exec vitest run test/sdk/cart/priceMock.test.ts`. `applyPriceMock([item], 'pdp-divergence')` devolve o item com o mesmo `price` e o mesmo `priceState`. `PriceMockSwitch.tsx` contém `pdp-divergence`. Em `shownPrice.test.ts`, o modo devolve o preço da linha mais 1 mesmo com o mapa naquele preço. `readPriceMock` devolve `null` com `NODE_ENV=production` e sem `window`. (C5)
6. `pnpm --filter @faststore/core test` passa 160 arquivos e 1347 testes. `pnpm --filter @faststore/components test` passa 8 arquivos e 74 testes.

Um `unitMultiplier` diferente de 1 grava o preço já multiplicado na PDP e a linha compara o preço sem esse fator. A frase pode aparecer com o backend parado. Fora de estoque e a validação da PDP conservam um número já gravado. O brinde continua em `Gift`, sem esta frase. Dois sellers do mesmo SKU compartilham a chave. A frase fica em inglês, fora de `priceMessages`. Fora de produção, com `pdp-divergence`, o HTML do servidor pode divergir do cliente. A primeira pintura da PDP pode gravar o número estático até a `ClientProductQuery` voltar.
