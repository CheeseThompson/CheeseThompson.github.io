# Clay Lanches – cardápio, pedidos e painel da equipe

Site de uma página só, com três usos:

- **Cliente:** `#mesa-5` (o número da mesa) ou `#mesa-5-codigo` (link do QR). Cardápio com fotos, **pedido pelo celular** com carrinho, e botões **Chamar garçom** e **Pedir a conta** (cronômetro, cancelar e aviso de "garçom a caminho").
- **Equipe:** `#equipe`, com usuário e senha. O painel é feito para celular, com menu embaixo.
  - **Garçom:** pedidos dos clientes (confirmar ou recusar), chamados, prontos para entregar, mesas em tela cheia com busca de itens.
  - **Cozinha:** só vê os pedidos em preparo e marca **Pronto**.
  - **Dono:** tudo isso, mais resumo do dia, relatórios por período (com CSV), cardápio (itens, categorias, fotos, estoque), equipe (criar e excluir logins), loja (status, horário, número de mesas) e QR codes das mesas.
- **Aplicativo (PWA):** o painel pode ser instalado no celular, tablet ou computador.

Banco de dados: **Supabase** (Postgres, tempo real, login, armazenamento de fotos).

## Configurar o banco (uma vez)

1. Crie um projeto grátis em https://supabase.com.
2. **SQL Editor:** rode, nesta ordem, `supabase/schema.sql`, `supabase/schema-v2.sql` e `supabase/schema-v3.sql`.
3. **Authentication > Sign In / Providers > Email:** desligue **Allow new users to sign up**.
4. **Criar o dono:** em **Authentication > Users > Add user**, e-mail `dono@clay-lanches.app`, senha com 6+ caracteres, marcando **Auto Confirm User**. Depois, no SQL Editor:

       insert into public.profiles (user_id, username, name, role)
       select id, 'dono', 'Dono', 'owner' from auth.users where email = 'dono@clay-lanches.app';

   Para entrar no site, o usuário é `dono` (sem o e-mail).
5. **Função que cria/exclui logins:** publique `supabase/functions/staff-admin/index.ts` (Edge Functions > Deploy a new function > Via Editor, nome `staff-admin`). Se já tinha publicado, publique de novo: a versão nova aceita o cargo Cozinha.
6. **Fechamento do dia pelo servidor (recomendado):** em **Database > Extensions** ative `pg_cron` e rode `supabase/cron.sql`.
7. **Project Settings > API:** copie a **Project URL** e a chave **anon public** (a da aba Legacy, que começa com `eyJ`). Nunca use a `service_role` no site.

Senhas precisam ter no mínimo 6 caracteres (regra do Supabase).

## Rodar no seu computador

    cp .env.example .env     # preencha SUPABASE_URL e SUPABASE_ANON_KEY
    python3 build.py         # gera dist/index.html

## Publicar no GitHub Pages

1. **Settings > Secrets and variables > Actions:** crie `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
2. **Settings > Pages > Source:** escolha **GitHub Actions**.
3. A cada `git push` na `main`, o site é montado e publicado (`.github/workflows/pages.yml`).

Endereço: `https://SEU-USUARIO.github.io/clay-lanches/` (use `#mesa-5` e `#equipe` no fim).

## Como funciona

**Pedido pelo celular.** O cliente monta o pedido e envia. O garçom recebe com som, confirma e os itens entram na conta da mesa em nome dele. Itens de cozinha e espetinho vão para a tela da cozinha; só bebida vai direto para "pronto". Quando a cozinha marca pronto, o garçom vê e marca entregue, e o cliente acompanha cada etapa no celular. Pelo painel, o garçom também pode **Enviar à cozinha** o que lançou na mesa.

**QR codes e códigos.** Na aba **QR das mesas**, o dono gera um código para cada mesa e imprime os QR codes (24 por padrão, ou o número definido na aba Loja). Com códigos ativos, só quem escaneia o QR da mesa consegue chamar o garçom ou pedir. A conferência é feita no banco. Sem códigos, qualquer link de mesa funciona.

**Estoque.** No cadastro do item, o dono pode informar o estoque. Cada item lançado ou confirmado baixa o estoque, e o item some do cardápio quando chega a zero. Vazio significa sem controle.

**Categorias.** O dono cria e edita categorias na aba Cardápio e escolhe se vão para a cozinha.

**Dia de vendas.** Vai até 6h da manhã (vendas de madrugada contam para o dia anterior). No horário de fechamento o resumo do dia (faturamento, lucro, ranking, quem mais vendeu) é salvo no histórico, pelo servidor (cron) e também pelo painel do dono. **Lucro estimado** = preço menos custo, só em itens com custo cadastrado.

**Relógio.** O cronômetro dos chamados usa a hora do servidor, então celulares com a hora errada não atrapalham.

**Alertas.** Som e vibração para chamado novo, pedido novo, pedido pronto (garçom) e pedido novo na cozinha. Repete a cada 25 segundos enquanto houver algo sem atender. A tela fica ligada e a faixa vermelha avisa quando cai a internet. O som só toca com o app aberto.

## Instalar como aplicativo

- **Android (Chrome):** menu do painel (Mais) > **Instalar app**.
- **iPhone/iPad (Safari):** Compartilhar > **Adicionar à Tela de Início**.
- **Computador (Chrome/Edge):** ícone de instalar no fim da barra de endereço.

## Estrutura

- `src/app.js`, `src/app.css`: código e estilo. `src/qr.js`: gerador de QR code. `src/sw.js`: service worker. `src/supabase-adapter.js`: liga ao Supabase.
- `build.py`: cardápio original (itens e preços) e montagem do HTML.
- `public/`: manifesto e ícones do aplicativo. `assets/`: logo e miniaturas.
- `supabase/`: tabelas e regras (`schema*.sql`), fechamento do dia (`cron.sql`) e a função `staff-admin`. Sem segredos.

## Segurança e limites conhecidos

- Cliente (sem login) só lê cardápio e status, cria e cancela chamados e pedidos da própria mesa. Todo o resto exige login, e só o dono altera cardápio, horário, vendas, códigos e logins. Isso é garantido no banco.
- Os pedidos dos clientes são legíveis por qualquer pessoa com o site aberto (itens, mesa e observação), porque o cliente precisa acompanhar o status. Não guardam dados pessoais.
- Sem códigos de mesa ativos, qualquer pessoa pode criar chamados falsos. Ative os códigos.
