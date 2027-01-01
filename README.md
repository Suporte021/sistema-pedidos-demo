# Plataforma de pedidos, reservas e agendamentos

Este sistema deixa o cliente pedir, reservar ou agendar **no próprio site**, pelo celular. O dono vê o pedido no painel, recebe aviso com som e pode instalar o painel como aplicativo. O WhatsApp continua disponível, mas só como extra.

Cada negócio tem a própria página, por exemplo `/loja/sabor-da-chapada`, com nome, fotos, cores, contato e horário. A Sabor da Chapada continua funcionando como uma dessas lojas.

## O que o cliente ganha

- Cardápio, reserva ou agenda no celular, sem precisar ficar só no WhatsApp.
- Acompanhamento ao vivo: o status muda na página do pedido.
- Dá para instalar a página na tela inicial.

## O que o negócio ganha

- Pedido organizado, com endereço, pagamento e troco.
- Aviso de pedido novo no painel, com som e notificação.
- O dono atualiza cardápio, quartos ou serviços sem refazer o site.
- Um link só para mandar no Instagram e para os clientes.

## Tipos de loja

1. **Pedidos**: restaurante, pizzaria, lanchonete. O cliente monta a sacola e envia o pedido.
2. **Reservas**: pousada. O cliente escolhe o quarto, as datas e o número de hóspedes. O dono confirma ou recusa.
3. **Agendamentos**: barbearia, pet shop. O cliente escolhe o serviço, o profissional se quiser, a data e o horário. O mesmo horário não é marcado duas vezes.

Os cardápios, diárias e preços das lojas de demonstração são **exemplos**.

## Como rodar no computador

```bash
npm install
npm run dev
```

- Página inicial: `http://localhost:3000`
- Loja: `http://localhost:3000/loja/sabor-da-chapada`
- Painel da loja: `http://localhost:3000/loja/sabor-da-chapada/admin`
- Painel da plataforma: `http://localhost:3000/admin`

Neste computador, fora do site publicado:

- Painel da plataforma: usuário `admin`, senha `sabor-local`
- Sabor da Chapada: usuário `dono`, senha `sabor-local`
- Outras lojas de demonstração: usuário `dono`, senha `loja-local`

No site publicado as senhas vêm só das variáveis de ambiente e do banco. Elas não ficam escritas no código.

## Como adicionar uma loja nova

1. Entre em `/admin` com o usuário de super-admin.
2. Preencha nome, endereço curto (só letras minúsculas e hífen) e o tipo.
3. O sistema mostra a senha da loja **uma vez**. Anote e passe para o dono.
4. O dono entra em `/loja/endereco-curto/admin`, troca os dados e cadastra o cardápio, os quartos ou os serviços.
5. No site de vitrine, o botão principal aponta para `/loja/endereco-curto`.

Se a senha se perder, o super-admin gera outra no mesmo painel.

## Senhas e variáveis

Estas variáveis ficam no Render, em Environment. Não coloque senha no código.

- `DATABASE_URL`: Postgres, de preferência Neon com `sslmode=require`. Sem ela, o sistema usa SQLite só para teste. No plano gratuito do Render o disco some quando o serviço reinicia.
- `ADMIN_PASSWORD`: senha antiga do painel. Continua valendo como senha do super-admin se `SUPER_ADMIN_PASSWORD` estiver vazia. Também vira a senha inicial da Sabor da Chapada na primeira vez.
- `SUPER_ADMIN_USER`: usuário do painel da plataforma. Se vazio, o sistema usa `admin`.
- `SUPER_ADMIN_PASSWORD`: senha do super-admin.
- `SESSION_SECRET`: segredo para manter o login. Se vazio, o sistema gera um e guarda no banco.
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`: chaves da notificação no celular. Sem elas, no computador o sistema gera chaves locais. No site publicado, cadastre as três.
- `STORE_SEED_PASSWORD`: opcional. Se preenchida, as lojas de demonstração nascem com essa senha. Se vazia no site publicado, o super-admin gera a senha de cada loja.
- `NODE_VERSION`: `24.24.0`
- `PORT`: o Render define sozinho.

A senha de cada loja fica no banco, embaralhada. O sistema não mostra a senha antiga. Para trocar, use **Gerar nova senha** no painel da plataforma.

## Publicação no Render

O arquivo `render.yaml` descreve um Web Service. Use o serviço que já existe. Não crie outro.

1. Build: `npm ci --include=dev && npm run build`
2. Start: `npm start`
3. O processo escuta `0.0.0.0` na porta `PORT`.
4. Cadastre `DATABASE_URL` do Neon antes de usar de verdade.
5. Cadastre as chaves VAPID e as senhas do super-admin.

Sem Postgres, pedidos e alterações somem no próximo deploy.

## Tecnologia

- Next.js, React e TypeScript
- PostgreSQL quando existe `DATABASE_URL`; SQLite só se ela estiver vazia
- As tabelas são criadas sozinhas ao ligar o sistema
