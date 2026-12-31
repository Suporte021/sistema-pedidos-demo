# Sabor da Chapada — pedidos online

Sistema de pedidos para restaurante pequeno, no estilo de um cardápio digital com sacola, checkout e painel do dono. A loja de demonstração se chama **Sabor da Chapada** e fica em Morro do Chapéu, no interior da Bahia. O mesmo sistema serve para outro restaurante: o dono troca nome, fotos, cores, horário, taxa e cardápio no painel.

## O que o cliente ganha

- Cardápio no celular, com foto, descrição, preço, adicionais e observação.
- Pedido sem cadastro: nome, WhatsApp, entrega ou retirada, endereço completo, pagamento e troco.
- Confirmação com número do pedido e acompanhamento: recebido, em preparo, saiu para entrega, entregue.
- Botão de WhatsApp com o pedido já escrito, caso a loja prefira confirmar por mensagem.

## O que o restaurante ganha

- Pedido organizado, com endereço, forma de pagamento e troco. Menos erro do que anotar no WhatsApp.
- Aviso de pedido novo no navegador ou no celular, com som. Dá para instalar o painel na tela inicial.
- Cardápio e preços atualizados pelo próprio dono, sem refazer o site.
- Resumo do dia: quantidade de pedidos e faturamento.
- Um link só para mandar no Instagram, no status e para os clientes.

## Tecnologia

- **Next.js** (React) para as páginas e a API.
- **TypeScript**, HTML e CSS.
- **PostgreSQL** quando existe `DATABASE_URL`. Sem essa variável, o sistema grava em SQLite, em `data/sabor.sqlite`, e carrega o cardápio de demonstração ao ligar.
- No plano gratuito do Render o disco não é permanente: pedidos e alterações do painel somem quando o serviço reinicia, a menos que `DATABASE_URL` aponte para um Postgres.
- **PWA**: o painel pode ser instalado no celular e receber notificação de pedido novo.

A interface está em português. Quem já mexe com HTML, CSS e JavaScript consegue ler o código; o Python não é necessário para usar ou publicar.

## Como rodar no computador

```bash
npm install
npm run dev
```

Abra `http://localhost:3000` para o cardápio e `http://localhost:3000/admin` para o painel.

Neste computador, fora de produção, a senha local do painel é `sabor-local`. Em produção a senha vem só da variável `ADMIN_PASSWORD`. Ela não fica escrita no código.

## Como personalizar para outro cliente

1. Entre no painel.
2. Em **Loja**, troque nome, frase, logo, capa, cores, WhatsApp, endereço, taxa de entrega, pedido mínimo, chave Pix, horário e o botão de aberto/fechado.
3. Em **Cardápio**, crie categorias e itens, envie fotos, mude preços e pause o que acabou.
4. Em cada item, os adicionais ficam um por linha, no formato `nome|preço`, por exemplo `Bacon|5,00`.
5. Troque o WhatsApp de demonstração `5574988880000` pelo número real da loja. Sem isso, o botão de WhatsApp não chega no restaurante.

As fotos de demonstração são imagens livres do Unsplash, guardadas em `public/food`.

## Painel

- Lista de pedidos ao vivo, com som e notificação.
- Detalhe do pedido, mudança de status e marcação de pago.
- Resumo de pedidos e faturamento do dia, no horário da Bahia.

## Publicação no Render

O arquivo `render.yaml` descreve um Web Service gratuito.

1. Envie este repositório para o GitHub.
2. No Render, crie um Web Service a partir desse repositório, ou aplique o Blueprint.
3. Build command: `npm ci --include=dev && npm run build`
4. Start command: `npm start`
5. O processo escuta `0.0.0.0` na porta da variável `PORT`.
6. Node: `24.24.0`, também indicado em `.node-version`.

Variáveis:

- `ADMIN_PASSWORD`: obrigatória em produção. É a senha do painel em `/admin`. No Blueprint o Render gera um valor; copie-o em Environment e troque se quiser. Não coloque a senha no código.
- `DATABASE_URL`: opcional. Se estiver preenchida com um Postgres, o sistema usa esse banco e guarda pedidos entre reinícios. Se estiver vazia, usa SQLite e recria o cardápio de demonstração quando o arquivo não existe.
- `NODE_VERSION`: `24.24.0`
- `PORT`: o Render define sozinho.

Sem Postgres, use o SQLite só para demonstração. O plano gratuito do Render apaga o disco a cada deploy ou reinício.

## Publicação

Quando há Postgres, pedidos, cardápio e fotos enviadas pelo painel ficam no banco. O disco do servidor não é usado para guardar esses dados.
