# Oferta Natalina CPPEM: Plano de Combate PMPE / PCPE

Página de venda estática (HTML + CSS + JS), no mesmo padrão do `comboPMPE`.

## Fluxo

1. **Abertura animada** (~3 s, só na 1ª visita da sessão, com botão "Pular"):
   brasões PMPE e PCPE entram girando, o logo CPPEM bate no centro com onda
   de choque e faíscas, o título "Oferta Natalina" entra e a cortina abre.
   Desligada para quem usa "reduzir movimento".
2. **Hero** com as duas ofertas lado a lado (PMPE | PCPE) e as 3 capas de cada.
   O botão de cada lado já escolhe a prova e rola até os planos.
3. **Planos:** passo 1, escolher a prova; passo 2, escolher a variação.
   É **um produto só**, o Plano de Combate Operacional, em 3 planos: Essencial, Avançado e Elite. Todos
   incluem o mesmo (plano + apostila + caderno de questões + Vade Mecum + 1 ano
   de acesso); muda só o número de correções individuais de redação com a
   professora (0, 3 ou 5).
4. Se a pessoa clicar em comprar sem ter escolhido a prova, abre um modal
   "Para qual prova é o seu plano?" e segue direto para o checkout.

A prova também pode vir pela URL: `?corp=pmpe` ou `?corp=pcpe` (útil em
anúncio segmentado). A escolha fica salva no navegador.

## Checkout

Os links ficam em `CHECKOUT`, no topo de `script.js`. É **um link por plano**, igual
para PMPE e PCPE; a prova escolhida vai no parâmetro `corporacao=pmpe|pcpe`, junto
com as UTMs, `sck`, `external_id`, `fbp` e `fbc`.

| Plano (`data-plano`) | Preço | Checkout |
|---|---|---|
| Essencial · sem correção (`sem_redacao`) | 12x R$ 62,29 / R$ 597 | `/pay/oferta-natalina-plano-de-combate-v1` |
| Avançado · 3 correções (`redacao_3`) | 12x R$ 83,15 / R$ 797 | `/pay/oferta-natalina-plano-de-combate-v2` |
| Elite (Recomendado) · 5 correções (`redacao_5`) | 12x R$ 104,02 / R$ 997 | `/pay/oferta-natalina-plano-de-combate-v3` |

O `produto` do evento `iniciar_checkout` sai como
`natal_plano_operacional_{plano}_{corp}` (ex.: `natal_plano_operacional_redacao_3_pmpe`).

## Prazo

`DEADLINE = 25/12/2026 23:59:59 (-03:00)`. A contagem é real e não reinicia.
Depois do prazo, o contador mostra "encerrada", mas os botões continuam
funcionando: desative os produtos no checkout ou tire a página do ar.

## Tracking (dataLayer)

- `iniciar_checkout` → `{ valor, moeda, produto, plano, corporacao, cta }`
- `escolher_corporacao` → `{ corporacao, origem: hero | seletor | modal }`
- `abrir_escolha_corporacao` → quando o modal abre
- `ver_planos` → botões que rolam até os planos
- Sem id de regra de clique da PixelX. Se precisar, crie a regra por
  `[data-checkout]`.

## Assets

- `pmpe-*.png` / `pcpe-*.png`: capas de resumo (apostila), caderno e Vade Mecum
- `operacional.webp`, `tatico.webp`, `supremo.webp`: não usados mais (ficam na pasta)

## Checklist antes do disparo

- [x] Links de checkout reais (v1, v2, v3)
- [ ] Preços conferidos nos 3 cards
- [ ] Testar: comprar sem escolher a prova → modal → checkout certo
- [ ] Testar `?corp=pcpe` já marcando PCPE
- [ ] Teste no celular (abertura, barra fixa, contagem)
- [ ] Para rever a abertura: aba anônima nova (ela só roda 1x por sessão)
