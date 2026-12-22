# ADR-0011. Try again de preço também no minicart

- **Status**: Accepted
- **Date**: 2026-12-14

## Context

O [adr-0010](adr-0010-retry-de-preco-na-pdp.md) criou o Try again só na PDP. O roadmap `preco-telas-e-mock` deixou o minicart sem o botão, na fase 2.

Com uma linha sem preço, o minicart somava zero e mostrava `Subtotal` e `Total` em 0. O comprador não tinha como pedir o preço de novo sem sair da tela. A frase de indisponível aparecia com o peso e o tamanho do preço de venda, no lugar do número.

## Decision

O Try again também existe no minicart, quando a linha tem `available: false` e `reasonKey` é `PRICE_REQUEST_FAILED`. Uma linha com `PRICE_REQUIRES_LOGIN` mostra a frase e o botão `Sign in`, que leva a `/login?returnUrl=...` com a página atual; ela não oferece Try again.

A frase de falha na request é `Price temporarily unavailable`.

O clique pede uma nova validação do carrinho, a mesma que o `cartStore` já faz quando a sessão muda. O preço lido para decidir o resultado é o que a resposta traz; quando a resposta é `null`, o carrinho já estava válido e a linha conserva o estado que tinha. O resultado passa pelo mock local, então `request-error` conta como falha.

A frase fica pequena, regular e alinhada ao fim, num bloco próprio no lugar do preço. Durante a request ela mostra `Calculating your price…`.

O freio é o do [adr-0010](adr-0010-retry-de-preco-na-pdp.md): uma request por clique, espera de 2 s e 4 s, 3 tentativas por SKU em 60 s, estado em `sessionStorage` e bloqueio imediato em 429. A chave é `cart:{sku}`, separada da chave da PDP.

Com alguma linha sem preço, o rodapé esconde `Subtotal` e `Total` e desabilita o checkout. Sem o preço, a soma seria zero.

## Consequences

Um total em 0 deixa de aparecer no minicart. O comprador lê a frase e pode pedir o preço de novo sem reload.

O retry do minicart cobre o carrinho inteiro, não a linha clicada: a validação é a mesma para todos os itens. O resultado responde sobre o SKU do botão clicado.

A chave `cart:{sku}` não compartilha o contador da PDP. Um limite gasto na PDP não bloqueia o minicart, e o contrário também vale.

O limite de requests continua no BFF e no upstream. O botão só evita cliques repetidos. A prateleira e a busca continuam sem o botão, como no adr-0010.

O checkout desabilitado aqui é só do minicart. O bloqueio do checkout fica no [adr-0008](adr-0008-checkout-nao-avanca-sem-preco.md).