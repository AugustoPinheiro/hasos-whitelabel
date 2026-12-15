# Hasos White-label

**Seu próprio SaaS de ligações pelo WhatsApp, com a sua marca e o seu preço.**

Um app pronto para revendedores [Hasos](https://hasos.com.br/revenda): seus clientes criam conta, colocam crédito por **Pix ou cartão** (via [AbacatePay](https://abacatepay.com)), conectam o WhatsApp deles e fazem e recebem ligações de voz direto do navegador. Tudo com o seu nome, a sua cor e o seu preço. Por baixo, a [API da Hasos](https://hasos.com.br/guides) faz a parte de voz.

> Você paga R$ 29,90 por número para a Hasos e cobra quanto quiser do seu cliente. A diferença é sua.

![Página inicial](docs/prints/home.png)

---

## O que vem pronto

| | |
|---|---|
| 🎨 **Sua marca** | Nome, slogan, cor e logo por variável de ambiente. Nenhuma menção à Hasos nas telas. |
| 👤 **Conta do cliente** | Cadastro e login com e-mail e senha. |
| 💰 **Carteira pré-paga** | Saldo, recarga por Pix (QR Code e copia e cola) ou cartão de crédito (com parcelamento opcional) e extrato. |
| 📱 **Números de WhatsApp** | O cliente adiciona um número, paga o primeiro período e conecta pelo QR Code, como no WhatsApp Web. |
| 📞 **Discador no navegador** | Ligar, atender, recusar, mudo e desligar. A interface é sua; a voz vem da Hasos. |
| 🔁 **Cobrança automática** | Cada número é renovado da carteira a cada 30 dias. Sem saldo, ele é suspenso e volta sozinho depois da recarga. |
| 🧾 **Histórico de ligações** | Últimas ligações feitas e recebidas de cada número, com a duração. |
| 🛠️ **Admin** | Clientes, saldos, números, receita, o seu saldo na Hasos e a sua margem, mais crédito manual. |

## Telas

| Números | Conectar o WhatsApp |
|---|---|
| ![Números](docs/prints/numeros.png) | ![QR Code](docs/prints/conectar.png) |

| Carteira com Pix | Pagamento com cartão |
|---|---|
| ![Pix](docs/prints/carteira-pix.png) | ![Cartão](docs/prints/carteira-cartao.png) |

| Discador | Admin |
|---|---|
| ![Discador](docs/prints/discador.png) | ![Admin](docs/prints/admin.png) |

---

## Como o dinheiro anda

```
Seu cliente ──Pix/cartão──▶ AbacatePay ──▶ sua conta AbacatePay
     │                                          (o dinheiro é seu)
     └─ carteira no seu app ─▶ paga cada número a cada 30 dias

Você ──recarga──▶ sua carteira de revenda na Hasos ─▶ R$ 29,90 por número
```

- O cliente **nunca paga a Hasos**. Ele paga você, pela sua conta AbacatePay.
- Quando o cliente adiciona um número, o app desconta o seu preço da carteira dele e cria o número na **sua** conta Hasos, que desconta R$ 29,90 da sua carteira de revenda.
- Se a sua carteira na Hasos estiver sem saldo, o número não é criado e o valor volta para a carteira do cliente na hora. Mantenha saldo na Hasos (o admin mostra quanto você tem).

**Exemplo:** cobrando R$ 99 por número, 20 clientes com 1 número cada rendem R$ 1.980 a cada 30 dias, com custo de R$ 598 na Hasos, menos as taxas da AbacatePay.

## O que você precisa

1. **Conta de revenda na Hasos.** Crie em [hasos.com.br/revenda](https://hasos.com.br/revenda) (entrada a partir de R$ 600, que vira crédito). Depois pegue a **chave de API** em Configurações.
2. **Conta na AbacatePay.** Em [abacatepay.com](https://abacatepay.com), pegue a **chave de API** e, para aceitar cartão, a **chave pública** (`pk_…`) em Integração → Checkout próprio. Comece no Modo Teste (`abc_dev_…`).
3. **Um servidor com Postgres e HTTPS**, ou a Vercel com um Postgres (Neon, Supabase…). O microfone e o pagamento só funcionam em HTTPS.

## Subindo em 15 minutos

### Opção A: VPS com Docker

```bash
git clone https://github.com/AugustoPinheiro/hasos-whitelabel.git
cd hasos-whitelabel
cp .env.example .env        # preencha marca, preço e chaves
docker compose up -d --build
```

O app sobe na porta 3000 (só para o próprio servidor). Coloque um proxy com HTTPS na frente, por exemplo o [Caddy](https://caddyserver.com) com `reverse_proxy localhost:3000`. As tabelas do banco são criadas sozinhas no primeiro start, e o serviço `renovacao` cobra os números de hora em hora.

### Opção B: Vercel

1. Faça um fork e importe na Vercel.
2. Crie um Postgres (Neon ou Supabase) e coloque a URL em `DATABASE_URL`.
3. Preencha as variáveis do `.env.example` em Settings → Environment Variables.
4. O `vercel.json` já agenda a renovação uma vez por dia. No plano Pro da Vercel você pode trocar para de hora em hora (`0 * * * *`).

### Depois de subir

1. **Webhook da AbacatePay:** em Integração → Webhooks → Criar webhook, escolha **Webhook v2**, URL `https://SEU-DOMINIO/api/webhooks/abacatepay`, o mesmo secret de `ABACATEPAY_WEBHOOK_SECRET` e o evento **`transparent.completed`**.
2. Crie a sua conta no app com um e-mail de `ADMIN_EMAILS` para ver a tela `/admin`.
3. Teste no Modo Teste da AbacatePay: Pix pago pelo botão de simular no painel deles, ou cartão `4242 4242 4242 4242`.
4. Troque para as chaves de produção quando estiver tudo certo.

## Configuração

Todas as opções estão comentadas no [`.env.example`](.env.example).

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_BRAND_NAME`, `_TAGLINE`, `_COLOR`, `_LOGO_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL` | Sua marca |
| `PRICE_PER_NUMBER_CENTS`, `BILLING_DAYS` | Quanto e a cada quantos dias o cliente paga por número |
| `MIN_TOPUP_CENTS`, `MAX_TOPUP_CENTS`, `MAX_INSTALLMENTS` | Limites de recarga e parcelas no cartão |
| `DATABASE_URL` | Postgres |
| `HASOS_API_KEY` | Sua chave de API da Hasos (só no servidor) |
| `ABACATEPAY_API_KEY`, `NEXT_PUBLIC_ABACATEPAY_PUBLIC_KEY`, `ABACATEPAY_WEBHOOK_SECRET` | AbacatePay |
| `ADMIN_EMAILS` | Quem vê o `/admin` |
| `CRON_SECRET` | Protege a rota de renovação |

## Como funciona por dentro

```
src/
  app/
    page.tsx                    página inicial com a sua marca
    entrar/, cadastro/          login e cadastro
    painel/                     números, carteira e cada número (conectar, discador, histórico)
    admin/                      visão do revendedor
    api/pagamentos/             Pix, cartão e consulta de pagamento
    api/webhooks/abacatepay/    confirmação de pagamento
    api/cron/renovar/           renovação dos números
  lib/
    hasos.ts                    cliente da API da Hasos (só servidor)
    abacatepay.ts               cliente da AbacatePay + validação do webhook
    wallet.ts                   crédito e débito da carteira
    payments.ts                 Pix, cartão e confirmação (credita uma vez só)
    numbers.ts                  adicionar, remover, renovar e suspender números
    auth.ts                     contas e sessões
    security.ts                 limite de tentativas e checagem de origem
  components/                   discador, conexão por QR Code, recarga
tests/                          testes da carteira, pagamentos, números e segurança
```

**Da API da Hasos**, o app usa: criar e remover número (`/v1/instances`), QR Code (`/v1/instances/:id/qr`), status, tokens do discador (`/v1/instances/:id/tokens`), histórico de ligações e o saldo da sua revenda. O discador é o [embed headless](https://hasos.com.br/guides) da Hasos: ele roda escondido e o componente `Dialer` desenha a interface. A documentação completa da API está em [hasos.com.br/guides](https://hasos.com.br/guides).

**Da AbacatePay**, usa a API v2 do checkout transparente: Pix (`/v2/transparents/create` com `PIX`), cartão (o formulário seguro `abacatepay.js` gera um token, e o servidor cobra com `CARD`) e o webhook `transparent.completed`.

## Segurança

Como cada revendedor sobe o próprio site com este código, ele foi feito para errar do lado seguro:

- **Chaves só no servidor.** A chave da Hasos e a da AbacatePay nunca vão para o navegador. O cliente só recebe um token do discador, que serve para um número e é revogado quando o número é suspenso.
- **Cartão fora do seu servidor.** O número e o CVV são digitados no formulário da AbacatePay; o seu app só vê um token de uso único.
- **Webhook autenticado.** Todo webhook precisa do seu secret **e** da assinatura HMAC da AbacatePay sobre o corpo. Sem os dois, é recusado.
- **Dinheiro creditado uma vez só.** Webhook, consulta e resposta do cartão podem avisar o mesmo pagamento; o crédito acontece numa transação que só passa na primeira vez, e nunca credita mais do que foi pago.
- **Saldo nunca negativo.** O débito confere e desconta o saldo no mesmo comando do banco, então duas cobranças ao mesmo tempo não furam a carteira.
- **Cada cliente só vê o que é dele.** Toda consulta filtra pelo cliente da sessão.
- **Senhas com scrypt**, sessão em cookie `httpOnly` + `SameSite=Lax` (o banco guarda só o hash do token).
- **Limite de tentativas** no login, cadastro e pagamentos (contra força bruta e teste de cartões roubados).
- **Checagem de origem** nas rotas de pagamento, além da proteção nativa do Next.js nas server actions.
- **Cabeçalhos de segurança:** CSP que só libera a Hasos e a AbacatePay, `frame-ancestors 'none'`, HSTS, `nosniff`.

Encontrou uma falha? Não abra issue pública: escreva para **seguranca@hasos.com.br**.

## Desenvolvimento

```bash
npm install
cp .env.example .env   # aponte DATABASE_URL para um Postgres local
npm run dev            # http://localhost:3000
npm test               # testes (banco em memória, sem chamadas externas)
npm run typecheck
```

## Licença

[MIT](LICENSE). Use, modifique e venda à vontade.
