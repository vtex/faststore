# Frase na descoberta

> **Status**: Reviewed
> **Roadmap**: preco-telas-e-mock #1
> **Branch**: preco-telas-e-mock/p1-frase-descoberta
> **PR**: —
> **Last updated**: 2026-11-30

## Goal

A descoberta mostra a frase no lugar do preço indisponível.

## Success Criteria

| # | Criterion | Traces to |
|---|---|---|
| C1 | Na PDP, na prateleira, na busca e na matriz de SKU aberta pela busca, `available: false` com `reasonKey` `PRICE_REQUIRES_LOGIN` mostra `Sign in to see the price`. Qualquer outra chave, inclusive vazia, mostra `Calculating` | Roadmap fase 1 In; [tdd-frase-preco-descoberta](../tdds/tdd-frase-preco-descoberta.md) `Key Flows > Frase na oferta indisponível`; [adr-0005](../adrs/adr-0005-frase-na-descoberta.md) `Decision` |
| C2 | Na PDP, na prateleira e na busca, o texto do preço de lista fica vazio quando `available` é `false` | Roadmap fase 1 In; [adr-0005](../adrs/adr-0005-frase-na-descoberta.md) `Decision` |
| C3 | O botão de compra da PDP, o botão do card quando existe, o botão de adicionar da busca e a quantidade de cada variante indisponível na matriz ficam desabilitados e não adicionam o item. Fora de estoque continua o botão de estoque que já existe | Roadmap fase 1 In; [tdd-frase-preco-descoberta](../tdds/tdd-frase-preco-descoberta.md) `Key Flows > Compra desabilitada`; [adr-0005](../adrs/adr-0005-frase-na-descoberta.md) `Decision` |
| C4 | Preço 0 com `available` diferente de `false` continua o número 0, com a compra habilitada | Roadmap fase 1 In; [adr-0002](../adrs/adr-0002-brinde-nao-e-preco-indisponivel.md) `Decision`; [adr-0005](../adrs/adr-0005-frase-na-descoberta.md) `Decision` |
| C5 | Fora de produção, `fsPriceMock` em `missing`, `unavailable`, `gift` e `priced` grava na oferta da tela o mesmo `priceState` de `applyPriceMock`. Em produção e no servidor a oferta não muda. `useOffer` e a query estática da PDP não pedem `priceState` | Roadmap fase 1 In e Out; [tdd-frase-preco-descoberta](../tdds/tdd-frase-preco-descoberta.md) `Key Flows > Mock local da oferta`; [adr-0006](../adrs/adr-0006-frase-le-a-oferta-da-tela.md) `Decision` |

## Recon

| Area | Finding |
|---|---|
| `packages/core/src/sdk/cart/priceLine.ts` | `formatCartLinePrice` devolve a frase de login ou `Calculating` quando `available === false` e `showReason` é verdadeiro. Com `showReason` falso devolve `''`. `DEFAULT_CART_PRICE_MESSAGES` traz as duas frases |
| `packages/core/src/components/cart/CartItem/CartItem.tsx` | O formatter chama `formatCartLinePrice` com `variant !== 'listing'` e as mensagens da seção do minicart. Esta fase não mexe nessa linha |
| `packages/core/src/sdk/cart/priceMock.ts` | `readPriceMock` devolve `null` em produção e sem `window`. `unavailable` grava `available: false` e `PRICE_REQUIRES_LOGIN`. `missing` tira `priceState`. `gift` zera o preço com `available: true`. `priced` garante preço positivo com `available: true` |
| `packages/core/src/components/cart/PriceMockSwitch/PriceMockSwitch.tsx` | O switch já grava `fsPriceMock` e recarrega a página. Os quatro modos desta fase já estão nele. `pdp-divergence` não entra |
| `packages/core/src/components/ui/ProductDetails/ProductDetailsSettings.tsx` | A PDP formata `price` ou `priceWithTaxes` da primeira oferta com `useFormattedPrice`. Fora de estoque esconde o preço e mostra `NotAvailableButton`. O `BuyButton` recebe `buyProps` de `useBuyButton` |
| `packages/components/src/molecules/BuyButton/BuyButton.tsx` | `BuyButton` repassa `disabled` para `Button` |
| `packages/core/src/components/product/ProductCard/ProductCard.tsx` | O card formata `lowPrice` e o `listPrice` de `offers[0]`. O fragmento `ProductSummary_product` não pede `priceState`. O botão só existe quando chega `onButtonClick` |
| `packages/components/src/molecules/ProductCard/ProductCardContent.tsx` | O preço e o botão somem quando `outOfStock`. O botão não tem `disabled`. O badge de desconto usa os números |
| `packages/core/src/components/ui/ProductShelf/ProductShelf.tsx` | A prateleira de página não passa `onButtonClick` |
| `packages/core/src/components/cart/CartRecommendationShelf/CartRecommendationProductCard.tsx` | O card de recomendação passa `onButtonClick`, que chama `useBuyButton` |
| `packages/core/src/components/search/SearchProductItem/SearchProductItem.tsx` | A busca formata `lowPrice` e monta a compra com `useBuyButton`. O fragmento é o mesmo do card |
| `packages/components/src/molecules/SearchProducts/SearchProductItemContent.tsx` | O bloco de preço não renderiza quando `value === 0` |
| `packages/components/src/molecules/SearchProducts/SearchProductItemControl.tsx` | O botão de adicionar só aparece em estoque e sem variantes. `disabled` cobre só o estado `inProgress`. `IconButton` repassa `disabled` |
| `packages/core/src/sdk/product/useAllVariantProducts.ts` | A matriz mapeia `offers[0].price` e não lê `priceState` |
| `packages/components/src/organisms/SKUMatrix/SKUMatrixSidebar.tsx` | Uma função `formatter` serve todas as linhas. A quantidade desabilita só por estoque. O preço de lista não existe nessa tabela |
| `packages/core/src/components/ui/SKUMatrix/SKUMatrixSidebar.tsx` | `buyButtonProps` inclui toda variante com `selectedCount`. O fragmento `ProductSKUMatrixSidebarFragment_product` não pede `priceState` |
| `packages/core/src/pages/[slug]/p.tsx` | `ServerProductQuery` espalha `ProductDetailsFragment_product`. Com `enableClientOffer`, `withFreshPriceToken` conserva o array de ofertas do servidor |
| `packages/core/src/sdk/product/useProductQuery.ts` | `ClientProductQuery` só espalha o fragmento da PDP |
| `packages/core/src/sdk/offer/index.ts`, `packages/core/src/sdk/offer/fetcher.ts` | `useOffer` lê o Intelligent Search direto e não vê `priceState` |
| `packages/api/src/platforms/vtex/typeDefs/offer.graphql` | `StoreOffer.priceState` já existe, com `available: Boolean!` e `reasonKey: String` |
| `packages/core/src/sdk/cart/useBuyButton.ts` | O clique adiciona o item. O hook não conhece `priceState` |

## Approach

A frase sai de `formatCartLinePrice` com `DEFAULT_CART_PRICE_MESSAGES`, lendo `priceState` da oferta que a tela já usa: a primeira na PDP, `offers[0]` no card e na busca, cada variante na matriz. O preço de venda usa `showReason` verdadeiro. O preço de lista usa `variant !== 'listing'` falso e fica com texto vazio. `available` diferente de `false` devolve o número que a tela já mostrava, inclusive 0. O controle de compra recebe `disabled` e o clique retorna antes de `cartStore.addItem`. Fora de estoque segue o ramo que já existe. `presentDiscoveryOffer` aplica `applyPriceMock` na oferta antes do formatter. Em produção e no servidor `readPriceMock` devolve `null`.

`priceState` entra na `ClientProductQuery`, no fragmento `ProductSummary_product` e no fragmento da matriz. A seleção pede só `available` e `reasonKey`. Colocar o campo dentro de `ProductDetailsFragment_product` mudaria a `ServerProductQuery`, e o adr-0006 proíbe mudar a query estática. A matriz não importa `formatCartLinePrice` no pacote de components: o core calcula a string e a célula renderiza essa string.

## Steps

- [x] **1. Oferta da descoberta** — criar `presentDiscoveryOffer` em `packages/core/src/sdk/cart/discoveryPrice.ts`. A função recebe a oferta, o número que a tela já mostra (`spot` e `spotWithTaxes`) e o mock, com default `readPriceMock()`. Chama `applyPriceMock` numa lista de um item. Com mock `null` ou `missing`, o número devolvido é o que a tela já mostra e `missing` tira `priceState`. Com `gift` ou `priced`, o número devolvido é o da oferta depois do mock. Com `unavailable`, o número permanece e `priceState` fica `{ available: false, reasonKey: 'PRICE_REQUIRES_LOGIN' }`. `canBuy` é `priceState?.available !== false`. Exportar `spotText(priceState, formatted, showReason)` como chamada direta de `formatCartLinePrice` com `DEFAULT_CART_PRICE_MESSAGES`. Exportar `variantsForCart`, que fica só com variantes de `selectedCount > 0` e `canBuy`. Testar em `packages/core/test/sdk/cart/discoveryPrice.test.ts` os textos de C1, C2 e C4, os quatro modos, `readPriceMock()` `null` com `NODE_ENV=production` e com `window` ausente.
  **Verify:** `pnpm --filter @faststore/core test -- test/sdk/cart/discoveryPrice.test.ts` — passou em 2026-11-27 (13 testes)
  **Commit:** d76d3c4852e36d6d8f26e8a3d20652dfb0c556b0
- [x] **2. Campo nas queries da tela** — em `packages/core/src/components/product/ProductCard/ProductCard.tsx`, no `offers.offers` de `ProductSummary_product`, pedir `priceState { available reasonKey }`. O mesmo bloco em `allVariantProducts.offers.offers` de `ProductSKUMatrixSidebarFragment_product`, em `packages/core/src/components/ui/SKUMatrix/SKUMatrixSidebar.tsx`. Em `packages/core/src/sdk/product/useProductQuery.ts`, ao lado de `...ProductDetailsFragment_product`, selecionar `offers { offers { priceState { available reasonKey } } }`. Não editar `ProductDetailsFragment_product`, `ServerProductQuery` em `packages/core/src/pages/[slug]/p.tsx`, nem `packages/core/src/sdk/offer/`. Não pedir `priceAffectingParams`. Rodar o generate do core e commitar o resultado do comando. Não editar `@generated/` à mão. O teste `packages/core/test/sdk/product/discoveryFragments.test.ts` lê esses arquivos e exige o campo nos três pontos novos, e a ausência de `priceState` na query estática, no fragmento da PDP e em `src/sdk/offer/`.
  **Verify:** `pnpm turbo run generate --filter=@faststore/core && pnpm --filter @faststore/core test -- test/sdk/product/discoveryFragments.test.ts` — passou em 2026-11-27 (generate e 4 testes)
  **Commit:** a3d2fd48eb66717423f3601bd8feb1dc3cec3743
- [x] **3. PDP** — em `ProductDetailsSettings.tsx`, ler `priceState` opcional da primeira oferta, porque o tipo do fragmento estático não tem o campo. Passar a oferta por `presentDiscoveryOffer` com o `price` e o `priceWithTaxes` que a tela já usa. O `value` e o `listPrice` de `ProductPrice` usam o número devolvido, respeitando `usePriceWithTaxes` como hoje. O `formatter` chama `spotText` com `showReason` verdadeiro no spot e falso quando `variant === 'listing'`. Com `canBuy` falso, `BuyButton` recebe `disabled` e o `onClick` retorna antes de `buyProps.onClick`. O hook `useBuyButton` continua no render. O ramo `outOfStock` não muda: esconde o preço e mostra `NotAvailableButton`. O teste `packages/core/test/components/product/ProductDetailsSettings.browser.test.tsx` mocka `useOverrideComponents` com o `BuyButton` e o `ProductPrice` reais, mocka `useBuyButton`, `useUI` e `useFormattedPrice` para devolver o prefixo `R$` mais o número. Cobre frase de login, frase genérica, lista vazia (`data-testid="list-price"` sem a moeda e sem a frase), botão desabilitado sem chamada ao spy, preço 0 disponível com botão habilitado, e fora de estoque com o título de indisponível e sem a frase.
  **Verify:** `pnpm --filter @faststore/core test -- test/components/product/ProductDetailsSettings.browser.test.tsx` — passou em 2026-11-27 (4 testes)
  **Commit:** 7607824a18ea2c8246cc8e7f1086b1b303a51f89
- [x] **4. Prateleira** — em `ProductCard.tsx`, aplicar `presentDiscoveryOffer` em `offers[0]`. O `value` do card continua `lowPrice` ou `lowPriceWithTaxes` quando o mock não reescreve o número. O `formatter` é o mesmo da PDP. `showDiscountBadge` fica falso quando `canBuy` é falso. Passar `buttonDisabled={!canBuy}` para o conteúdo. Em `ProductCardContent.tsx`, acrescentar `buttonDisabled?: boolean` e repassar `disabled` ao `Button`. A prateleira de página não ganha botão. `CartRecommendationProductCard` não muda: o clique deixa de disparar porque o botão nasce desabilitado. Fora de estoque continua escondendo preço e botão. O teste `packages/core/test/components/product/ProductCard.browser.test.tsx` mocka `useProductLink`, `useDeliveryPromise`, `getGlobalSettings` e `useFormattedPrice`. Cobre a frase, a lista vazia, a ausência de `data-fs-discount-badge`, o botão desabilitado sem chamar `onButtonClick`, o preço 0 disponível com botão habilitado, e o fora de estoque sem `data-testid="price"` e sem a frase.
  **Verify:** `pnpm --filter @faststore/core test -- test/components/product/ProductCard.browser.test.tsx` — passou em 2026-11-27 (3 testes)
  **Commit:** 7d51442582be549282a57e7d16020a396742567d
- [x] **5. Busca** — em `SearchProductItem.tsx`, aplicar `presentDiscoveryOffer` em `offers[0]` e o mesmo `formatter` da PDP. Passar `buyDisabled={!canBuy}` no `quickOrder`. Em `SearchProductItemContent.tsx`, renderizar `ProductPrice` também quando `value === 0`, para o brinde mostrar 0 e o indisponível com preço 0 mostrar a frase. Em `SearchProductItemControl.tsx`, acrescentar `buyDisabled?: boolean`. O `IconButton` fica `disabled` quando `buyDisabled` ou o estado é `inProgress`. `handleAddToCart` retorna antes do `onClick` quando `buyDisabled`. O ramo de fora de estoque, que esconde o botão e mostra o badge, não muda. O teste `packages/core/test/components/search/SearchProductItem.browser.test.tsx` usa um produto sem variantes, para o botão de adicionar existir, e mocka `useSearch`, `useUI`, `useOverrideComponents`, `useProductLink`, `useBuyButton` e `useFormattedPrice`. Cobre a frase, a lista vazia, o botão desabilitado sem chamar o spy, o preço 0 disponível visível, e o fora de estoque com o badge e sem o botão de adicionar.
  **Verify:** `pnpm --filter @faststore/core test -- test/components/search/SearchProductItem.browser.test.tsx` — passou em 2026-11-27 (3 testes)
  **Commit:** ef6ef46d91dffccb7a8957e27ba44cfadcf9ad0b
- [x] **6. Matriz de SKU** — em `discoveryPrice.ts`, exportar `toMatrixVariantPrice`. Ela chama `presentDiscoveryOffer` com o preço da oferta. Quando `canBuy` é falso, `priceLabel` é `spotText` com `showReason` verdadeiro. Quando `canBuy` é verdadeiro, `priceLabel` fica `undefined` e o número segue o formatter da célula. Em `useAllVariantProducts.ts`, gravar `price`, `priceWithTaxes`, `priceState` e `priceLabel` a partir dessa função. Em `IAllVariantProducts` (`packages/components/src/organisms/SKUMatrix/provider/SKUMatrixProvider.tsx`), acrescentar `priceLabel?: string` e `priceState` opcional. Em `SKUMatrixSidebar.tsx` do pacote components, a célula renderiza `priceLabel` quando existe e, no resto, o `Price` atual. O `QuantitySelector` também fica `disabled` quando `priceState?.available === false`. Em `packages/core/src/components/ui/SKUMatrix/SKUMatrixSidebar.tsx`, montar `buyButtonProps` com `variantsForCart`, para uma variante indisponível não entrar no clique do rodapé. O teste `packages/core/test/sdk/product/matrixPrice.test.ts` cobre `toMatrixVariantPrice` e `variantsForCart`. O teste `packages/components/test/organisms/SKUMatrix/SKUMatrixSidebar.test.tsx` renderiza a sidebar dentro de `SKUMatrix`, abre o painel com duas variantes e exige a frase com `data-fs-quantity-selector="disabled"` na indisponível, e o número com o seletor habilitado na disponível.
  **Verify:** `pnpm --filter @faststore/core test -- test/sdk/product/matrixPrice.test.ts && pnpm --filter @faststore/components test -- test/organisms/SKUMatrix/SKUMatrixSidebar.test.tsx` — passou em 2026-11-27 (4 testes no core, 1 no components)
  **Commit:** 3a21d69e503caea6542c82a042767300753ce278

## Verification

- **C1** — `pnpm --filter @faststore/core test -- test/components/product/ProductDetailsSettings.browser.test.tsx test/components/product/ProductCard.browser.test.tsx test/components/search/SearchProductItem.browser.test.tsx test/sdk/product/matrixPrice.test.ts` e `pnpm --filter @faststore/components test -- test/organisms/SKUMatrix/SKUMatrixSidebar.test.tsx` — passou em 2026-11-28
- **C2** — os três testes de browser acima exigem `data-testid="list-price"` sem moeda e sem frase — passou em 2026-11-28
- **C3** — os três testes de browser exigem o controle desabilitado e o spy de compra em zero chamadas. O teste da matriz exige `data-fs-quantity-selector="disabled"` e `variantsForCart` deixa a variante indisponível de fora. O caso fora de estoque da PDP mostra o título de indisponível e o do card não tem `data-testid="price"` — passou em 2026-11-28
- **C4** — `pnpm --filter @faststore/core test -- test/sdk/cart/discoveryPrice.test.ts` mais o caso de preço 0 disponível nos três testes de browser — passou em 2026-11-28
- **C5** — `pnpm --filter @faststore/core test -- test/sdk/cart/discoveryPrice.test.ts test/sdk/product/discoveryFragments.test.ts` — passou em 2026-11-28
- **Suíte** — `pnpm --filter @faststore/core test` (157 arquivos, 1321 testes) e `pnpm --filter @faststore/components test` (7 arquivos, 72 testes) — passou em 2026-11-28

## Rulings

- `priceState` da PDP entra só na `ClientProductQuery`, ao lado do fragmento — `ProductDetailsFragment_product` também compõe a `ServerProductQuery`, e o adr-0006 proíbe mudar a query estática — a primeira pintura segue numérica até o cliente voltar.
- Sem mock, card e busca continuam no `lowPrice`. Com `gift` ou `priced`, o número vem da oferta depois de `applyPriceMock` — a prateleira mostra o agregado, então o mock no `offers[0].price` sozinho não apareceria — com o mock ligado, a prateleira deixa o agregado.
- A prateleira de página não ganha botão de compra. O card desabilita o botão quando `onButtonClick` existe — `ProductShelf` não passa esse callback; o card de recomendação passa — a prateleira sem botão segue sem controle de compra.
- A matriz não ganha coluna de preço de lista. A frase substitui o único número, e a lista vazia fica nas telas que já usam `ProductPrice` — a matriz não mostra uma lista vazia.
- `useBuyButton` continua no render. O botão é que fica `disabled` e o clique retorna antes de adicionar — o diagrama do TDD descreve a ação, e um hook não pode ser condicional — o hook ainda monta o item.
- Fora de estoque na PDP e no card continua escondendo o preço e mostrando o caminho de estoque, mesmo com `available: false` — o adr-0005 separa os dois botões — um SKU sem estoque e sem preço mostra o botão de estoque.
- A busca renderiza o preço quando o valor é 0 — o guard `value !== 0` esconderia o 0 do brinde e a frase de um indisponível zerado — um item de busca com preço 0 passa a mostrar o número.
- O mock é lido no render, como `useCart` — o switch já recarrega a página — com o mock ligado, o HTML do servidor pode divergir do cliente. Isso fica fora de produção.
- O badge de desconto do card não renderiza quando `canBuy` é falso — o badge compara os números e anunciaria desconto ao lado da frase — o card indisponível fica sem badge.
- O fallback da `ClientProductQuery` e o `deepmerge` da PDP usam cast — o produto estático não tem `priceState`, e o tipo novo exige o campo — a primeira pintura segue numérica; um cast errado só esconderia erro de tipo, sem mudar a query.

## Risks & Open Questions

Pedir `priceState` muda o hash da persisted query uma vez em `ClientProductQuery`, nas queries que usam `ProductSummary_product` e em `ClientAllVariantProductsQuery`. O adr-0005 aceita essa troca.

A primeira pintura da PDP continua numérica até a `ClientProductQuery` voltar. Com `enableClientOffer`, `useOffer` conserva as ofertas do servidor e o número permanece. O mock cobre os dois caminhos na máquina. Os dois ficam fora desta fase, no adr-0006.

A fase 2 lê o preço que este slot mostrou. O número que `presentDiscoveryOffer` devolve é esse preço. Esta fase não grava memória de cliente e não cria o modo `pdp-divergence`.

Try again, Sign in e loading ficam fora, como no Out da fase. O minicart não é refeito. Nenhuma dependência de fase. A stream B não bloqueia esta.

## References

| Doc | Type | Why it matters here |
|---|---|---|
| [adr-0005](../adrs/adr-0005-frase-na-descoberta.md) | Binding (ADR) | Frase, lista vazia, compra desabilitada, estoque separado, preço 0 |
| [adr-0006](../adrs/adr-0006-frase-le-a-oferta-da-tela.md) | Binding (ADR) | A oferta renderizada, o mock, `useOffer` e a query estática intactos |
| [adr-0001](../adrs/adr-0001-contrato-do-price-state.md) | Binding (ADR) | `available` e `reasonKey` publicado como `String`. A tela não lê `priceVariations` |
| [adr-0002](../adrs/adr-0002-brinde-nao-e-preco-indisponivel.md) | Binding (ADR) | Preço 0 com `available` diferente de `false` não é a frase |
| [tdd-frase-preco-descoberta](../tdds/tdd-frase-preco-descoberta.md) | Reference | Slots, fragmentos, mock e compra desabilitada |
| [tdd-frase-preco-minicart](../tdds/tdd-frase-preco-minicart.md) | Reference | `formatCartLinePrice` e os modos de `fsPriceMock` |
| [frase-do-preco-fica-na-vitrine](../knowledge/frase-do-preco-fica-na-vitrine.md) | Reference | A frase fica na vitrine. A descoberta usa os defaults, não um rótulo da API |
| [query-de-preco-nao-e-argumento-nativo](../knowledge/query-de-preco-nao-e-argumento-nativo.md) | Reference | Esta fase não declara quantidade nem pagamento na busca |
| [sessão](../brainstorms/preco-externo-storefront/session.md) | Reference | Thread `Telas e mock local`. Try again e Sign in ficam de fora. `useOffer` e o HTML estático ficam no preço default |
| [roadmap](../roadmaps/preco-telas-e-mock/roadmap.md) | Roadmap (Phase #1) | Contrato desta fase. Branch `preco-telas-e-mock/p1-frase-descoberta`. Fragmento reservado em `carryover-phase-1.md` |

## Smell Review

O código revisto termina em `5bdde8d315cf870aaebcf4dcf04324561dc5208a`. O commit que só grava esta seção fica de fora. O plano permanece Built.

Complexidade ciclomática estimada: o Biome não mede esse número e `lizard` não está instalado. A conta parte de 1 e soma `if`, `for`, `catch`, `&&`, `||`, `??` e ternário. `?.` fica de fora. O teto é 10. Funções aninhadas entram na própria linha.

| Função | CC estimada |
| --- | --- |
| `rewritesNumber` | 2 |
| `canBuyOffer` | 1 |
| `presentDiscoveryOffer` | 3 |
| `spotText` | 1 |
| `discoveryPriceText` | 1 |
| `toMatrixVariantPrice` | 2 |
| `variantsForCart` | 1 |
| filtro de `variantsForCart` | 2 |
| `ProductCard` | 12 |
| `ProductDetailsSettings` | 13 |
| guarda do clique da PDP | 2 |
| `SearchProductItem` | 2 |
| `SKUMatrixSidebar` (core) | 3 |
| `useAllVariantProducts` | 1 |
| mapa das variantes | 2 |
| `Page` | 24 |
| `ProductCardContent` | 13 |
| `SearchProductItemContent` | 3 |
| `SearchProductItemControl` | 7 |
| `handleAddToCart` | 3 |
| `validateBlur` | 7 |
| `SKUMatrixSidebar` (components) | 4 |
| linha da matriz | 8 |

| Cheiro | Onde | Lente | Desfecho |
| --- | --- | --- | --- |
| `available !== false` estava em `presentDiscoveryOffer` e de novo em `variantsForCart` | `packages/core/src/sdk/cart/discoveryPrice.ts` (`canBuyOffer`) | DRY | Ajustado em `b3263808b48819f4a77a7706887546e92266053e` |
| O objeto `priceState` estava reescrito na PDP e em `useAllVariantProducts` | `DiscoveryPriceState` | DRY | Ajustado em `59a2ae3b392a83a4e869ff6842231ed6cedeb189` |
| `variant !== 'listing'` estava na PDP, no card e na busca | `discoveryPriceText` | DRY | Ajustado em `5bdde8d315cf870aaebcf4dcf04324561dc5208a` |
| `ProductCard` está em 12 | `packages/core/src/components/product/ProductCard/ProductCard.tsx` | complexidade | Aceito |
| `ProductDetailsSettings` está em 13 | `packages/core/src/components/ui/ProductDetails/ProductDetailsSettings.tsx` | complexidade | Aceito |
| `ProductCardContent` está em 13 | `packages/components/src/molecules/ProductCard/ProductCardContent.tsx` | complexidade | Aceito |
| `Page` está em 24 | `packages/core/src/pages/[slug]/p.tsx` | complexidade | Aceito |
| A quantidade da matriz lê `priceState.available === false`, a mesma regra de `canBuyOffer` | `packages/components/src/organisms/SKUMatrix/SKUMatrixSidebar.tsx` | DRY | Aceito |
| `IAllVariantProducts` repete os campos de `priceState` | `packages/components/src/organisms/SKUMatrix/provider/SKUMatrixProvider.tsx` | DRY | Aceito |
| `priceState { available reasonKey }` está em três operações | fragmento do card, `ClientProductQuery`, fragmento da matriz | DRY | Aceito |
| A PDP faz cast para ler `priceState` | `packages/core/src/pages/[slug]/p.tsx` e `ProductDetailsSettings.tsx` | regras escritas | Aceito |

### Avisos

`ProductCard` está em 12 — o card já decide estoque, imposto, anúncio, badge e botão — esta fase somou um `&&` em `canBuy` — vale repartir quando o card ganhar outro estado de preço.

`ProductDetailsSettings` está em 13 — a PDP já junta validação, imposto, quantidade, seletores e o botão — o guarda do clique ficou numa função à parte, com CC 2 — vale repartir quando a PDP ganhar outro estado de preço.

`ProductCardContent` está em 13 — cada slot do card é um ramo — esta fase só passou `disabled` — vale repartir quando o card ganhar outra ação.

`Page` está em 24 — a página já monta SEO, a oferta do cliente e o merge — esta fase só acrescentou os casts — vale repartir quando o merge da PDP mudar. `useOffer` e a query estática seguem no preço numérico.

A quantidade da matriz lê `priceState.available === false` — `@faststore/components` não importa o core, e a linha pública já carrega `priceState` — um `canBuy` seria o mesmo bit com outro nome — vale unir se a linha passar a vir de um pacote compartilhado.

`IAllVariantProducts` repete `available` e `reasonKey` — o pacote de components não importa o core — o tipo da linha pública é o lugar desse contrato — vale apontar para um tipo compartilhado se ele passar a existir abaixo dos dois pacotes.

As três queries pedem os mesmos dois campos — um fragmento compartilhado reescreve a persisted query, e `ProductDetailsFragment_product` também compõe a `ServerProductQuery` — vale unir só num fragmento que não entre na query estática.

Os casts da PDP existem — o produto estático não tem `priceState`, e o adr-0006 proíbe mudar a query estática e o `useOffer` — a primeira pintura segue numérica — vale tirar o cast quando o tipo puder citar o campo sem pedi-lo na query do servidor.

### Sugestões

- `packages/core/src/components/cart/CartItem/CartItem.tsx` mapeia `variant !== 'listing'` do mesmo jeito, com as mensagens da seção. Esta fase não refaz o minicart. Um helper único mexeria nessa linha.
- `packages/core/src/sdk/cart/priceMock.ts` (`MockableCartItem`) repete o objeto `priceState`. O mock do minicart fica de fora desta fase.
- `AGENTS.md` should gain a cyclomatic complexity ceiling. `biome.json` não define teto; esta revisão usou 10.

Os mesmos testes passaram depois dos ajustes, em 2026-11-30. A suíte antes dos ajustes foi a mesma.

- C1–C3 — os três testes de browser, `matrixPrice.test.ts` e `SKUMatrixSidebar.test.tsx` — pass, dentro das suítes abaixo
- C4 — `discoveryPrice.test.ts` (13) e o preço 0 nos três testes de browser — pass
- C5 — `discoveryPrice.test.ts` e `discoveryFragments.test.ts` (4) — pass
- Depois de `canBuyOffer` — `pnpm --filter @faststore/core test` — pass, 157 arquivos, 1321 testes
- Depois do tipo — `vitest run` em `discoveryPrice`, `matrixPrice`, `discoveryFragments` e `ProductDetailsSettings.browser` — pass, 4 arquivos, 25 testes
- Depois de `discoveryPriceText` — os três testes de browser mais `discoveryPrice` e `matrixPrice` — pass, 5 arquivos, 27 testes
- Suíte — `pnpm --filter @faststore/core test` — pass, 157 arquivos, 1321 testes. `pnpm --filter @faststore/components test` — pass, 7 arquivos, 72 testes

## Review

> **Verdict**: Approve
> **Date**: 2026-11-30
> **Commit reviewed**: `6f9752ea610428cc26fef0d02456304df4f9381f`

Achados bloqueantes: 0. Advisory: 0.

| # | Check | Onde | Contrato | Achado | Severidade |
| --- | --- | --- | --- | --- | --- |

Os commits da fase, de `b1b0b52aa` a `6f9752ea6`, fecham os quatro checks. A revisão lê o intervalo `ebb872082..6f9752ea6`. Os commits `d9c526041`, `1380ee3ad` e `10267a9ea` estão só na ponta atual de `preco-minicart-e-vitrine/p3-price-affecting-params` e registram o log do dispatcher.

Os passos 1 a 6 estão em `d76d3c485`, `a3d2fd48e`, `7607824a1`, `7d5144258`, `ef6ef46d9` e `3a21d69e5`. `b3263808b` nomeia `canBuyOffer` com a mesma condição `available !== false`. `59a2ae3b3` reusa `DiscoveryPriceState` no lugar do objeto repetido. `5bdde8d31` extrai `discoveryPriceText`, que chama `spotText` com `showReason` falso quando `variant === 'listing'`. Os três mudam estrutura. O comportamento fica o mesmo. As rulings ficam de pé.

`spotText` chama `formatCartLinePrice` com `DEFAULT_CART_PRICE_MESSAGES`. `PRICE_REQUIRES_LOGIN` devolve `Sign in to see the price`. Qualquer outra chave, vazia, nula ou ausente, devolve `Calculating`. `showReason` falso devolve `''`. `available` diferente de `false` devolve o número já formatado, inclusive 0.

A PDP, o card e a busca passam a oferta por `presentDiscoveryOffer` e formatam com `discoveryPriceText`. Com `canBuy` falso, a PDP e a busca desabilitam o controle e o clique retorna antes de `buyProps.onClick`. O card passa `buttonDisabled` e o `Button` nasce `disabled`. Fora de estoque, a PDP esconde o preço e mostra `NotAvailableButton`. O card esconde preço e botão. A busca mantém o badge e esconde o botão de adicionar. A prateleira de página segue sem `onButtonClick`. O badge de desconto do card fica de fora quando `canBuy` é falso.

A matriz grava `priceLabel` em `toMatrixVariantPrice`. A célula renderiza essa string. O `QuantitySelector` fica `disabled` quando `priceState.available === false`. `variantsForCart` deixa a variante indisponível fora do clique do rodapé.

`presentDiscoveryOffer` aplica `applyPriceMock` na oferta da tela. `missing` tira `priceState` e conserva o número. `unavailable` grava `{ available: false, reasonKey: 'PRICE_REQUIRES_LOGIN' }`. `gift` zera o preço com `available: true`. `priced` garante preço positivo com `available: true`. `readPriceMock()` devolve `null` com `NODE_ENV=production` e sem `window`. `ClientProductQuery`, `ProductSummary_product` e o fragmento da matriz pedem `available` e `reasonKey`. `ServerProductQuery`, `ProductDetailsFragment_product` e `src/sdk/offer/` ficam sem `priceState`. O documento gerado de `ServerProductQuery` também fica sem o campo. O de `ClientProductQuery` pede o campo.

ADR-0001: a tela lê `available` e `reasonKey` e não pede `priceVariations`. ADR-0002: preço 0 com `available` diferente de `false` continua o número, com a compra habilitada. ADR-0005: frase no lugar do número, lista vazia, compra desabilitada e estoque no caminho que já existe. Try again, Sign in e loading ficam fora. ADR-0006: `useOffer` e a query estática seguem sem `priceState`. O mock grava na oferta antes do slot, fora de produção. Nada cruza o Out da fase.

Os testes novos afirmam a frase, o texto da lista, o controle desabilitado e o spy em zero. Nenhum está skipped. O valor esperado está escrito no teste. O `readFileSync` falha se o campo sair dos três pontos novos ou entrar na query estática, no fragmento da PDP ou em `src/sdk/offer/`.

C1–C5 reexecutados nesta review, em 2026-11-30, com `pnpm --filter` a partir de `faststore-telas-a`. O filtro do core rodou a suíte inteira:

- C1–C3 — `ProductDetailsSettings.browser.test.tsx` (4), `ProductCard.browser.test.tsx` (3), `SearchProductItem.browser.test.tsx` (3), `matrixPrice.test.ts` (4) e `SKUMatrixSidebar.test.tsx` (1) — pass
- C4 — `discoveryPrice.test.ts` (13) e o preço 0 nos três testes de browser — pass
- C5 — `discoveryPrice.test.ts` (13) e `discoveryFragments.test.ts` (4) — pass
- Suíte — `pnpm --filter @faststore/core test` — pass, 157 arquivos, 1321 testes. `pnpm --filter @faststore/components test` — pass, 7 arquivos, 72 testes

## Walkthrough

1. Em `faststore-telas-a`, rode `pnpm --filter @faststore/core test -- test/components/product/ProductDetailsSettings.browser.test.tsx`. Com `PRICE_REQUIRES_LOGIN` aparece `Sign in to see the price`. Com `reasonKey` vazio aparece `Calculating`. O `data-testid="list-price"` fica sem `R$` e sem as duas frases. O `buy-button` está desabilitado e o spy de compra permanece em zero depois do clique. Preço 0 com `available: true` mostra `R$ 0` e o botão habilitado chama o spy uma vez. Fora de estoque mostra `Unavailable`, sem `data-testid="price"` e sem as frases. (C1, C2, C3, C4)
2. Rode `pnpm --filter @faststore/core test -- test/components/product/ProductCard.browser.test.tsx`. A frase de login aparece, a lista fica sem moeda e sem frase, e `data-fs-discount-badge` fica ausente. O botão `Add` está desabilitado e o spy permanece em zero. Preço 0 disponível mostra `R$ 0` com o botão habilitado. Fora de estoque fica sem `data-testid="price"`, sem a frase e sem o botão. (C1, C2, C3, C4)
3. Rode `pnpm --filter @faststore/core test -- test/components/search/SearchProductItem.browser.test.tsx`. A frase de login aparece, a lista fica sem moeda e sem frase, e o botão `Add product to cart` está desabilitado com o spy em zero. Preço 0 disponível mostra `R$ 0` com o botão habilitado. Fora de estoque mostra o badge `Out of stock` e esconde o botão de adicionar. (C1, C2, C3, C4)
4. Rode `pnpm --filter @faststore/core test -- test/sdk/product/matrixPrice.test.ts` e `pnpm --filter @faststore/components test -- test/organisms/SKUMatrix/SKUMatrixSidebar.test.tsx`. `toMatrixVariantPrice` devolve `Sign in to see the price` para `PRICE_REQUIRES_LOGIN` e `Calculating` para a chave vazia. A variante comprável fica com `priceLabel` indefinido. `variantsForCart` conserva a selecionada e a sem `priceState`, e deixa de fora a indisponível e a com `selectedCount` 0. Na sidebar, a indisponível mostra a frase com `data-fs-quantity-selector="disabled"`. A disponível mostra `25` com o seletor habilitado. (C1, C3)
5. Rode `pnpm --filter @faststore/core test -- test/sdk/cart/discoveryPrice.test.ts test/sdk/product/discoveryFragments.test.ts`. Sem mock, o número da tela permanece. `missing` tira `priceState`. `unavailable` grava `available: false` e `PRICE_REQUIRES_LOGIN`. `gift` devolve 0 com `available: true`. `priced` devolve o preço da oferta, e um zero sobe para 10. Com `NODE_ENV=production` e sem `window`, a oferta permanece. Os três pontos novos pedem `priceState { available reasonKey }` e ficam sem `priceAffectingParams`. A query estática, o fragmento da PDP e `src/sdk/offer/` ficam sem `priceState`. (C4, C5)
6. `pnpm --filter @faststore/core test` passa 157 arquivos e 1321 testes. `pnpm --filter @faststore/components test` passa 7 arquivos e 72 testes.

A primeira pintura da PDP segue numérica até a `ClientProductQuery` voltar. Com `enableClientOffer`, `useOffer` conserva as ofertas do servidor e o número permanece. O mock, fora de produção, cobre esses dois caminhos na máquina. A prateleira de página continua sem botão de compra. A matriz fica sem coluna de preço de lista. A busca mostra o preço quando o valor é 0. Fora de produção, com o mock ligado, o HTML do servidor pode divergir do cliente.
