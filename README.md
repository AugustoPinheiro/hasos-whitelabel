# Hasos White-label

**O seu próprio SaaS de ligações pelo WhatsApp: sua marca, seu domínio, seu preço.**

Um app pronto para revendedores [Hasos](https://hasos.com.br/revenda). Seus clientes criam conta, testam grátis, assinam por mês com cartão ou Pix Automático (na **sua** conta [AbacatePay](https://abacatepay.com)) e fazem e recebem ligações de voz pelo WhatsApp direto do navegador. É como ter o seu próprio hasos.com.br, com a [API da Hasos](https://hasos.com.br/guides) fazendo a parte de voz por baixo.

> Você paga R$ 29,90 por número para a Hasos e cobra quanto quiser do seu cliente, todo mês, no automático. A diferença é sua.

![Página inicial](docs/prints/home.png)

---

## O que vem pronto

| | |
|---|---|
| 🎨 **Sua marca** | Nome, slogan, cor e logo por variável de ambiente. Nenhuma menção à Hasos para o seu cliente. |
| 🚀 **Página de vendas** | Página inicial com discador animado, prévia do painel com a sua marca, "por que pelo WhatsApp", para quem é, como funciona, calculadora de preço, dúvidas e botão fixo de teste grátis no celular. |
| 🎁 **Teste grátis** | Dias grátis no primeiro número de cada cliente. O cartão fica cadastrado e a assinatura começa sozinha. |
| 🔁 **Assinatura recorrente** | Cada número é uma assinatura mensal na AbacatePay (cartão ou Pix Automático). Cobrança, retentativa e recibos por conta deles. |
| 🧭 **Primeiros passos guiados** | Conta criada → teste grátis → QR Code → primeira ligação, com o painel mostrando onde o cliente está. |
| 📞 **Discador no navegador** | Teclado, ligar, atender, recusar, silenciar e desligar, com vários números. Funciona no celular. |
| 📊 **Painel e histórico** | Ligações do mês, minutos, taxa de atendimento e todas as ligações com filtro e gravação. |
| ✉️ **E-mails automáticos** | Boas-vindas, teste começou, teste acabando, assinatura ativa, pagamento falhou, cancelado, lembrete de pagamento não concluído e "esqueci minha senha" (via [Resend](https://resend.com)). |
| 🛠️ **Painel da revenda** | Clientes, receita mensal, margem, números em teste e o seu saldo na Hasos: quanto vence em 30 dias, em quantos dias acaba e se a recarga automática está ligada. |
| 🔎 **Pronto para o Google** | `sitemap.xml`, `robots.txt` e título/descrição com a sua marca; painel e área logada ficam fora da busca. |
| 🧾 **Teste grátis sem custo para você** | O número de um cliente em teste também é teste na Hasos: não sai do seu saldo, e se o cliente desistir é apagado na hora. |

## Telas

| Depoimentos (só aparecem se você cadastrar) | Esqueci minha senha |
|---|---|
| ![Depoimentos](docs/prints/depoimentos.png) | ![Esqueci minha senha](docs/prints/esqueci-senha.png) |

| Primeiros passos | Checkout da assinatura |
|---|---|
| ![Primeiros passos](docs/prints/onboarding.png) | ![Checkout](docs/prints/checkout.png) |

| Conectar o WhatsApp | Painel |
|---|---|
| ![QR Code](docs/prints/conectar.png) | ![Painel](docs/prints/painel.png) |

| Discador | Em ligação |
|---|---|
| ![Discador](docs/prints/discador.png) | ![Em ligação](docs/prints/discador-em-ligacao.png) |

| Ligações | Assinatura |
|---|---|
| ![Ligações](docs/prints/ligacoes.png) | ![Assinatura](docs/prints/assinatura.png) |

| Pagamento pendente | Cadastro |
|---|---|
| ![Pagamento pendente](docs/prints/pagamento-pendente.png) | ![Cadastro](docs/prints/cadastro.png) |

**Painel da revenda** (só você vê):

![Revenda](docs/prints/admin.png)

| No celular | | |
|---|---|---|
| ![Página inicial no celular](docs/prints/celular-home.png) | ![Discador no celular](docs/prints/celular-discador.png) | ![Painel no celular](docs/prints/celular-painel.png) |

> Os prints são do modo demonstração (`npm run demo`), com a marca de exemplo "Fala Pronto" e depoimentos de exemplo. O checkout de verdade é a página da AbacatePay.

---

## Feito para vender

O código já vem com o que costuma separar uma página que só "existe" de uma que vende:

- **Título que fala da dor, não do recurso.** O padrão é *"Cliente não atende número desconhecido. O seu WhatsApp, ele atende."*. Troque em `NEXT_PUBLIC_HEADLINE` para falar com o seu nicho (clínicas, imobiliárias, cobrança…).
- **Cada botão responde o que o cliente pensa antes de clicar:** quanto tempo leva, quanto custa hoje e como sai. *"Leva 30 segundos. Nada é cobrado hoje e você cancela com 1 clique."*
- **"Falar no WhatsApp"** com o seu número de vendas (`NEXT_PUBLIC_SALES_WHATSAPP`): no topo da página, flutuando na tela e na barra do celular. Pequena empresa costuma querer conversar antes de assinar.
- **Depoimentos** de clientes de verdade (`TESTIMONIALS`). Sem depoimento, a seção some: o código nunca mostra prova inventada.
- **Pixel do Meta e Google Analytics** (`NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_GA_ID`) com os eventos que importam para otimizar anúncio: cadastro (`CompleteRegistration`), início do teste (`StartTrial`), assinatura (`Subscribe`, com valor) e clique no WhatsApp (`Contact`). A página de nova senha nunca é enviada para eles. Se você ligar pixel, avise na sua política de privacidade (LGPD).
- **Funil na tela Revenda:** cadastros → foram ao pagamento → começaram → pagando, mostrando em que etapa você mais perde gente e o que fazer. Do lado, a lista de quem **parou no meio** nos últimos 14 dias, com um botão para escrever para cada um.

## Como o dinheiro anda

```
Seu cliente ──assinatura mensal (cartão / Pix Automático)──▶ sua conta AbacatePay
                                                              (o dinheiro é seu)

Você ──saldo pré-pago──▶ sua carteira de revenda na Hasos ──▶ R$ 29,90 por número/mês
```

- **Cliente → você:** cada número é uma assinatura mensal na sua AbacatePay. Quem cobra, tenta de novo quando o cartão falha e manda recibo é a AbacatePay.
- **Você → Hasos:** o seu saldo de revenda paga R$ 29,90 por número a cada 30 dias.

### Seu saldo na Hasos

**Teste grátis que não custa nada para você.** Quando um cliente começa o teste, o app cria o número na Hasos como teste (`trial: true`):

- os primeiros **7 dias** não descontam do seu saldo; o primeiro mês só é cobrado quando o teste da Hasos acaba;
- se o cliente cancelar durante o teste, o número é apagado da Hasos na hora e você não paga nada;
- se o seu `TRIAL_DAYS` for maior que 7, a Hasos começa a cobrar no 8º dia, mesmo com o cliente ainda em teste com você;
- para começar um teste, o seu saldo precisa cobrir um mês de um número;
- você pode começar até **3 testes a cada 30 dias**, ou tantos quantos números pagos você tiver, se forem mais. Apagar um número em teste não devolve a vaga.

Passou do limite? O app cria o número normalmente, cobrando o mês na hora, e o cliente nem percebe.

**Saber quando recarregar.** A tela **Revenda** do app e o Financeiro da Hasos mostram:

- quanto vence nos próximos 30 dias (renovações e testes que terminam);
- quanto falta para cobrir esse valor;
- em quantos dias o saldo acaba, com um aviso quando os próximos 30 dias não estão cobertos.

Os mesmos dados vêm da API em `GET /v1/billing/reseller` (campos `runway`, `autoRecharge` e `trialNumbers`), se você quiser montar o seu próprio alerta.

**Recarga automática.** No Financeiro da Hasos, cadastre um cartão (nada é cobrado na hora) e ligue a recarga automática:

- quando o saldo não cobre os próximos 30 dias, a Hasos cobra o cartão sozinha;
- o valor é no mínimo um mês de todos os seus números, ou o valor que você escolher, se for maior;
- se o cartão for recusado, tenta de novo em 24 horas e avisa no painel.

Seus números não param por falta de saldo.

## Quanto você pode ganhar

Cada número custa R$ 29,90 por mês na Hasos. O preço para o seu cliente é você quem define (`PRICE_PER_NUMBER_CENTS`), e as ligações já estão incluídas.

Projeção com o preço padrão de **R$ 99 por número**. O lucro por número fica em cerca de **R$ 65 por mês**:

| Números ativos | Você recebe | Paga à Hasos | Taxa do cartão* | **Seu lucro/mês** | **Por ano** |
|---:|---:|---:|---:|---:|---:|
| 10 | R$ 990 | R$ 299 | R$ 41 | **R$ 600** | R$ 7,2 mil |
| 25 | R$ 2.475 | R$ 748 | R$ 102 | **R$ 1.576** | R$ 18,9 mil |
| 50 | R$ 4.950 | R$ 1.495 | R$ 203 | **R$ 3.202** | R$ 38,4 mil |
| 100 | R$ 9.900 | R$ 2.990 | R$ 407 | **R$ 6.454** | R$ 77,4 mil |
| 250 | R$ 24.750 | R$ 7.475 | R$ 1.016 | **R$ 16.209** | R$ 194,5 mil |

O lucro muda com o preço que você cobra. Por número, por mês:

| Preço para o cliente | Lucro por número | Com 50 números | Com 100 números |
|---:|---:|---:|---:|
| R$ 69 | R$ 36 | R$ 1.754/mês | R$ 3.559/mês |
| R$ 99 | R$ 65 | R$ 3.202/mês | R$ 6.454/mês |
| R$ 149 | R$ 113 | R$ 5.614/mês | R$ 11.279/mês |

\* Considera cerca de 3,5% + R$ 0,60 por cobrança no cartão. Confira a sua taxa atual no painel da AbacatePay.

O lucro já desconta R$ 50 por mês de servidor. Os impostos sobre o seu faturamento ficam de fora, porque dependem do seu regime. A entrada de R$ 600 na Hasos não é custo: ela vira crédito e paga os primeiros números.

**O efeito de bola de neve:** cada cliente paga todo mês, sozinho, no cartão. Com 5 clientes novos por mês e poucos cancelamentos, em um ano você passa de 50 números: cerca de R$ 3 mil por mês de receita recorrente, cobrada no automático.

> São projeções, não promessas. O resultado depende de quantos clientes você conquista e mantém.

## A jornada do seu cliente

1. Conhece a sua marca na página inicial e clica em **Testar grátis**.
2. Cria a conta (nome, e-mail e senha) e recebe o e-mail de boas-vindas.
3. No painel, clica em **Começar teste grátis** e cadastra o cartão no checkout da AbacatePay. Nada é cobrado hoje.
4. Volta para o app, que confirma o pagamento sozinho, e escaneia o QR Code com o WhatsApp.
5. Liga e atende pelo discador. O painel mostra os números do mês.
6. Dois dias antes do fim do teste, recebe um lembrete. No fim, a assinatura começa sozinha.
7. Se o cartão falhar, o número continua funcionando enquanto a AbacatePay tenta de novo, e o cliente vê um aviso para atualizar o cartão. Se a assinatura for cancelada, as ligações param na hora e o número é removido depois de alguns dias.

## O que você precisa

1. **Conta de revenda na Hasos.** Crie em [hasos.com.br/revenda](https://hasos.com.br/revenda): a entrada é a partir de R$ 600, vira crédito e a conta é ativada na hora. Pegue a **chave de API** no painel e, se quiser, já ligue a **recarga automática** em Financeiro.
2. **Conta na AbacatePay** com **assinaturas** liberadas. Pegue a chave de API v2. Comece no Modo Teste (`abc_dev_…`).
3. **Um servidor com Postgres e HTTPS**, ou a Vercel com um Postgres (Neon, Supabase…). O microfone só funciona em HTTPS.
4. Opcional: conta na **Resend** com o seu domínio verificado, para os e-mails.

## Subindo em 15 minutos

### Opção A: VPS com Docker

```bash
git clone https://github.com/AugustoPinheiro/hasos-whitelabel.git
cd hasos-whitelabel
cp .env.example .env        # preencha marca, preço e chaves
docker compose up -d --build
```

O app sobe na porta 3000 (só para o próprio servidor). Coloque um proxy com HTTPS na frente, por exemplo o [Caddy](https://caddyserver.com) com `reverse_proxy localhost:3000`. As tabelas são criadas sozinhas no primeiro start, e o serviço `manutencao` roda a rotina de hora em hora.

### Opção B: Vercel

1. Faça um fork e importe na Vercel.
2. Crie um Postgres (Neon ou Supabase) e coloque a URL em `DATABASE_URL`.
3. Preencha as variáveis do `.env.example` em Settings → Environment Variables.
4. O `vercel.json` agenda a rotina uma vez por dia. No plano Pro da Vercel, troque para de hora em hora (`0 * * * *`).

### Depois de subir

1. **Webhook da AbacatePay:** em Integração → Webhooks, crie um **Webhook v2** com a URL `https://SEU-DOMINIO/api/webhooks/abacatepay`, o mesmo secret de `ABACATEPAY_WEBHOOK_SECRET` e os eventos `subscription.completed`, `subscription.trial_started`, `subscription.renewed`, `subscription.payment_failed` e `subscription.cancelled`.
2. Crie a sua conta no app com um e-mail de `ADMIN_EMAILS` para ver a tela **Revenda**.
3. Teste no Modo Teste da AbacatePay com o cartão `4242 4242 4242 4242`.
4. Troque para as chaves de produção quando estiver tudo certo.

Para monitorar, aponte o seu serviço de uptime para `https://SEU-DOMINIO/api/saude` (200 = app e banco respondendo). No Docker ele já é o healthcheck.

O produto da assinatura (preço e teste grátis) é criado sozinho na sua AbacatePay na primeira vez. Se você mudar o preço, um produto novo é criado e vale para as próximas assinaturas.

## Configuração

Todas as opções estão comentadas no [`.env.example`](.env.example).

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_BRAND_NAME`, `_TAGLINE`, `_COLOR`, `_LOGO_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL` | Sua marca |
| `APP_URL` | Endereço público do app |
| `PRICE_PER_NUMBER_CENTS` | Mensalidade por número |
| `TRIAL_DAYS` | Dias de teste grátis no primeiro número (0 desliga) |
| `CANCEL_GRACE_DAYS` | Dias até remover um número cancelado |
| `ABACATEPAY_PIX_AUTOMATICO` | Oferecer Pix Automático (só sem teste grátis) |
| `DATABASE_URL` | Postgres |
| `HASOS_API_KEY` | Sua chave de API da Hasos (só no servidor) |
| `ABACATEPAY_API_KEY`, `ABACATEPAY_WEBHOOK_SECRET` | AbacatePay |
| `RESEND_API_KEY`, `EMAIL_FROM` | E-mails (opcional) |
| `ADMIN_EMAILS` | Quem vê a tela Revenda |
| `CRON_SECRET` | Protege a rotina de manutenção |
| `TRUSTED_PROXIES` | Quantos proxies seus ficam na frente do app (padrão `1`; use `2` com Cloudflare + Caddy) |

## Como funciona por dentro

```
src/
  app/
    page.tsx                     página inicial com a sua marca
    entrar/, cadastro/           login e cadastro
    painel/                      painel, discador, ligações, números e assinatura
    admin/                       tela Revenda
    api/webhooks/abacatepay/     eventos das assinaturas
    api/cron/manutencao/         rotina de hora em hora
    api/numeros/[id]/            QR Code e confirmação de pagamento
    api/ligacoes/…/gravacao      gravação de uma ligação
  lib/
    hasos.ts                     cliente da API da Hasos (só servidor)
    abacatepay.ts                cliente da AbacatePay + validação do webhook
    numbers.ts                   vida de um número: checkout → teste/ativo → pendente → cancelado
    webhook.ts                   traduz os eventos da AbacatePay
    email.ts                     e-mails pela Resend
    auth.ts, security.ts         contas, sessões, limite de tentativas
  components/                    discador, barra lateral, QR Code, telas
tests/                           ciclo da assinatura, webhooks, e-mails e segurança
```

**Da API da Hasos**, o app usa:

- criar número (com `trial: true` quando o cliente está em teste) e remover número;
- QR Code, status e reconectar;
- tokens do discador;
- histórico e gravações de ligações;
- o saldo da sua revenda, com a previsão de quando acaba. O discador é o [embed headless](https://hasos.com.br/guides) da Hasos: ele roda escondido e o componente `Dialer` desenha a interface. A documentação completa está em [hasos.com.br/guides](https://hasos.com.br/guides).

**Da AbacatePay**, usa a API v2 de assinaturas: produto com ciclo mensal e teste grátis, checkout de assinatura, consulta, cancelamento, portal do cliente e os webhooks `subscription.*`.

**A rotina de manutenção** (de hora em hora) confere na AbacatePay os pagamentos cujo webhook não chegou, tenta de novo criar números que falharam, manda os lembretes de e-mail e remove da Hasos os números cancelados depois da carência, para o seu custo parar.

## Segurança

Como cada revendedor sobe o próprio site com este código, ele foi feito para errar do lado seguro:

- **Chaves só no servidor.** A chave da Hasos e a da AbacatePay nunca vão para o navegador. O cliente só recebe um token do discador, que serve para um número e é revogado quando a assinatura é cancelada.
- **Cartão fora do seu servidor.** O cliente paga na página da AbacatePay; o seu app nunca vê dados de cartão.
- **Webhook autenticado.** Todo webhook precisa do seu secret **e** da assinatura HMAC da AbacatePay sobre o corpo. Além disso, o checkout do evento tem que ser o que o app criou para aquele número, e eventos de teste não valem em produção.
- **Nada em dobro.** Webhook repetido, fora de ordem ou chegando junto com a consulta não cria número duas vezes nem reativa uma assinatura cancelada.
- **Teste grátis só no primeiro número**, para ninguém abrir números grátis em sequência.
- **Cada cliente só vê o que é dele.** Toda consulta filtra pelo cliente da sessão; gravações só abrem se a ligação for de um número do cliente.
- **Senhas com scrypt**, sessão em cookie `httpOnly` + `SameSite=Lax` (o banco guarda só o hash do token).
- **Limite de tentativas** no login, cadastro, checkout e "esqueci minha senha", contado pelo IP que o **seu** proxy viu (um `X-Forwarded-For` inventado pelo cliente não burla o limite).
- **"Esqueci minha senha" sem vazar quem é cliente:** a resposta é a mesma para qualquer e-mail. O link vale 1 hora, serve uma vez só, o banco guarda só o hash e trocar a senha derruba todas as sessões abertas.
- **Cabeçalhos de segurança:** CSP restrita, `frame-ancestors 'none'`, HSTS, `nosniff`.
- **Modo demonstração só em desenvolvimento.** Num build de produção ele não existe.
- **Checado a cada push:** o GitHub Actions roda tipos, testes, build, `npm audit` e uma busca por chaves de produção no código; o Dependabot abre as atualizações de dependências.

Encontrou uma falha? Não abra issue pública: [relate de forma privada](https://github.com/AugustoPinheiro/hasos-whitelabel/security/advisories/new). Veja o [SECURITY.md](SECURITY.md).

## Desenvolvimento

```bash
npm install
cp .env.example .env   # aponte DATABASE_URL para um Postgres local
npm run dev            # http://localhost:3000
npm test               # testes (banco em memória, sem chamadas externas)
npm run typecheck
```

**Modo demonstração** (todas as telas sem nenhuma chave, com dados de exemplo):

```bash
DATABASE_URL=postgres://…@localhost:5432/demo npm run demo
# entre com ana@demo.local (cliente) ou admin@demo.local (revenda), senha demo12345
```

## Licença

[MIT](LICENSE). Use, modifique e venda à vontade.
