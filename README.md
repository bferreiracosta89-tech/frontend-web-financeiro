# Web — Controle de Restauração Financeira

Next.js 14 (App Router) + Tailwind + Recharts. Sincroniza com o backend do Render. Backup no Google Drive do usuário.

## Telas

- **Painel** — gráficos rosca/barras, crédito disponível, gastos do mês
- **Dívidas** — CRUD completo com todos os campos detalhados (contrato, juros, parcelas pagas)
- **Gastos** — diários com auto-vínculo a compras parceladas no cartão
- **Contas** — limites de cartão/cheque especial com crédito disponível
- **Renda** — renda + mínimo existencial + reserva, com cálculo de capacidade
- **Negociações** — histórico de contatos com credores
- **Jurídico** — plano de protocolo Lei 14.181/2021
- **Configurações** — sincronização e backup no Drive

## Como rodar

```bash
cp .env.example .env.local
# preencha NEXT_PUBLIC_API_URL e NEXT_PUBLIC_GOOGLE_CLIENT_ID
npm install
npm run dev
```

## Deploy no Vercel

1. Suba o repositório no GitHub.
2. https://vercel.com → New Project → importe.
3. Configure env vars: `NEXT_PUBLIC_API_URL` (a URL do Render) e `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (a credencial Web do Google Cloud).
4. Em https://console.cloud.google.com/apis/credentials, adicione a URL do Vercel (ex.: `https://seu-app.vercel.app`) em "Authorized JavaScript origins" do client ID Web.
5. Deploy.

## Backup no Drive

Quando o usuário clica em "Fazer backup agora", o app pede autorização ao escopo `drive.file` (só vê os próprios arquivos do app). O backup é um JSON enviado para a pasta **"Restauracao-Financeira"** no Drive do usuário. Backup automático: 1x por dia ao abrir o site, se já autorizado.

## Sync

Ao abrir o site: pull do servidor. A cada 5 minutos: pull silencioso. Mudanças feitas em qualquer página vão direto pela API (REST) — o `/sync` é usado para puxar atualizações feitas no mobile.

## Pagamentos mensais (atualização)

Adicionado em cada dívida da página `/dividas`:
- **Pagar parcela** — abate valor + parcelasPagas +1
- **Pago parcial** — abate só o que pagou
- **Amortizar** — pagamento extra, abate sem contar parcela
- **Liquidar** — quita com desconto opcional
- **Não paguei** — registra mês não pago (só histórico)

Cada modal mostra o efeito previsto antes de confirmar. O abate do saldo é automático.

Nova tela `/mes-a-mes`: matriz credor × competência com símbolos coloridos. Clicar numa célula mostra os pagamentos do mês com opção de excluir (reverte o abate).
