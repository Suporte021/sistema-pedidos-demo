insert into store_settings (
  id, name, tagline, logo_url, cover_url, primary_color, accent_color,
  whatsapp, phone, address, city, delivery_fee_cents, min_order_cents, is_open, hours, pix_key
) values (
  1,
  'Sabor da Chapada',
  'Comida caseira do interior, feita na hora',
  '/food/logo.jpg',
  '/food/cover.jpg',
  '#9a3412',
  '#3f6212',
  '5574988880000',
  '74988880000',
  'Praça da Matriz, 120',
  'Morro do Chapéu - BA',
  600,
  2500,
  true,
  '{"0":{"open":"11:00","close":"21:00"},"1":{"open":"11:00","close":"22:00"},"2":{"open":"11:00","close":"22:00"},"3":{"open":"11:00","close":"22:00"},"4":{"open":"11:00","close":"22:00"},"5":{"open":"11:00","close":"22:00"},"6":{"open":"11:00","close":"22:30"}}'::jsonb,
  '74988880000'
) on conflict (id) do nothing;

insert into categories (id, name, sort_order, active) values
  (1, 'Mais pedidos', 1, true),
  (2, 'Pratos da Chapada', 2, true),
  (3, 'Lanches', 3, true),
  (4, 'Porções', 4, true),
  (5, 'Bebidas', 5, true),
  (6, 'Sobremesas', 6, true)
on conflict (id) do nothing;

select setval('categories_id_seq', (select coalesce(max(id), 1) from categories));

insert into items (id, category_id, name, description, price_cents, photo_url, available, sort_order) values
  (1, 1, 'Carne de sol com macaxeira', 'Carne de sol desfiada na manteiga de garrafa, macaxeira cozida e vinagrete.', 4290, '/food/mesa.jpg', true, 1),
  (2, 1, 'Baião de dois da casa', 'Arroz, feijão verde, queijo coalho e carne seca. Serve bem uma pessoa.', 3490, '/food/arroz.jpg', true, 2),
  (3, 1, 'Hambúrguer Chapada', 'Pão brioche, blend 160g, queijo, alface, tomate e molho da casa.', 2890, '/food/burger.jpg', true, 3),
  (4, 2, 'Carne de sol completa', 'Acompanha arroz, feijão, farofa, vinagrete e macaxeira. Serve duas pessoas.', 6890, '/food/churrasco.jpg', true, 1),
  (5, 2, 'Frango caipira', 'Frango caipira ao molho, arroz branco e pirão. Porção generosa.', 4590, '/food/frango.jpg', true, 2),
  (6, 2, 'Peixe na chapa', 'Filé grelhado com legumes salteados e limão. Leve e bem temperado.', 4990, '/food/peixe.jpg', true, 3),
  (7, 2, 'Camarão ao alho e óleo', 'Camarões salteados no alho, azeite e cheiro-verde. Acompanha arroz.', 6290, '/food/camarao.jpg', true, 4),
  (8, 2, 'Costela no bafo', 'Costela assada lentamente, com batata, tomate e molho barbecue da casa.', 5490, '/food/bife.jpg', true, 5),
  (9, 2, 'Espetinho misto', 'Três espetos de carne com pimentão e cebola, farofa e vinagrete.', 2790, '/food/espeto.jpg', true, 6),
  (10, 2, 'Prato vegetariano', 'Salada completa com grão-de-bico, abacate, legumes assados e molho de iogurte.', 3290, '/food/salada.jpg', true, 7),
  (11, 3, 'Hambúrguer Chapada', 'Pão brioche, blend 160g, queijo, alface, tomate e molho da casa.', 2890, '/food/burger.jpg', true, 1),
  (12, 3, 'Misto quente da casa', 'Pão de forma na chapa, presunto, queijo e tomate. Simples e bem feito.', 1690, '/food/sanduiche.jpg', true, 2),
  (13, 3, 'Wrap de frango', 'Tortilha com frango desfiado, salada, molho e limão.', 2490, '/food/wrap.jpg', true, 3),
  (14, 3, 'Pizza marguerita', 'Molho de tomate, mussarela, manjericão e azeite. Tamanho médio, 8 fatias.', 3990, '/food/pizza.jpg', true, 4),
  (15, 3, 'Massa à bolonhesa', 'Penne com molho de carne bem apurado e queijo ralado.', 3290, '/food/massa.jpg', true, 5),
  (16, 4, 'Batata frita', 'Porção crocante com queijo ralado e cheiro-verde.', 1890, '/food/batata.jpg', true, 1),
  (17, 4, 'Caldo de abóbora', 'Caldo cremoso, servido quente, com sementes e cheiro-verde.', 1490, '/food/sopa.jpg', true, 2),
  (18, 4, 'Pão da casa', 'Cesta com pães artesanais para acompanhar o prato.', 1290, '/food/pao.jpg', true, 3),
  (19, 5, 'Suco natural 500ml', 'Laranja, acerola, maracujá ou caju. Feito na hora.', 990, '/food/suco.jpg', true, 1),
  (20, 5, 'Café coado', 'Café passado na hora, xícara grande.', 600, '/food/cafe.jpg', true, 2),
  (21, 5, 'Água mineral 500ml', 'Sem gás ou com gás.', 400, '/food/agua.jpg', true, 3),
  (22, 5, 'Refrigerante lata', 'Lata 350ml, bem gelada.', 700, '/food/suco.jpg', true, 4),
  (23, 6, 'Bolo de chocolate', 'Fatia generosa com cobertura cremosa.', 1400, '/food/bolo.jpg', true, 1),
  (24, 6, 'Creme de frutas', 'Creme gelado com morango fresco.', 1200, '/food/pudim.jpg', true, 2),
  (25, 6, 'Taça da casa', 'Sorvete, chocolate e biscoito. Para dividir ou não.', 1890, '/food/sorvete.jpg', true, 3),
  (26, 6, 'Panqueca doce', 'Panquecas com mel, banana e frutas vermelhas.', 1690, '/food/tapioca.jpg', true, 4)
on conflict (id) do nothing;

select setval('items_id_seq', (select coalesce(max(id), 1) from items));

insert into option_groups (id, item_id, name, required, min_select, max_select, sort_order) values
  (1, 1, 'Ponto da carne', true, 1, 1, 1),
  (2, 1, 'Adicionais', false, 0, 3, 2),
  (3, 2, 'Tamanho', true, 1, 1, 1),
  (4, 3, 'Ponto da carne', true, 1, 1, 1),
  (5, 3, 'Adicionais', false, 0, 4, 2),
  (6, 4, 'Ponto da carne', true, 1, 1, 1),
  (7, 11, 'Ponto da carne', true, 1, 1, 1),
  (8, 11, 'Adicionais', false, 0, 4, 2),
  (9, 14, 'Borda', false, 0, 1, 1),
  (10, 16, 'Tamanho', true, 1, 1, 1),
  (11, 19, 'Sabor', true, 1, 1, 1),
  (12, 21, 'Tipo', true, 1, 1, 1),
  (13, 22, 'Sabor', true, 1, 1, 1),
  (14, 9, 'Ponto', true, 1, 1, 1)
on conflict (id) do nothing;

select setval('option_groups_id_seq', (select coalesce(max(id), 1) from option_groups));

insert into options (id, group_id, name, price_cents, available, sort_order) values
  (1, 1, 'Ao ponto', 0, true, 1),
  (2, 1, 'Bem passada', 0, true, 2),
  (3, 1, 'Mal passada', 0, true, 3),
  (4, 2, 'Queijo coalho', 600, true, 1),
  (5, 2, 'Ovo frito', 300, true, 2),
  (6, 2, 'Farofa extra', 400, true, 3),
  (7, 3, 'Individual', 0, true, 1),
  (8, 3, 'Para dois', 1400, true, 2),
  (9, 4, 'Ao ponto', 0, true, 1),
  (10, 4, 'Bem passado', 0, true, 2),
  (11, 5, 'Bacon', 500, true, 1),
  (12, 5, 'Ovo', 300, true, 2),
  (13, 5, 'Cheddar extra', 400, true, 3),
  (14, 5, 'Cebola caramelizada', 350, true, 4),
  (15, 6, 'Ao ponto', 0, true, 1),
  (16, 6, 'Bem passada', 0, true, 2),
  (17, 7, 'Ao ponto', 0, true, 1),
  (18, 7, 'Bem passado', 0, true, 2),
  (19, 8, 'Bacon', 500, true, 1),
  (20, 8, 'Ovo', 300, true, 2),
  (21, 8, 'Cheddar extra', 400, true, 3),
  (22, 8, 'Cebola caramelizada', 350, true, 4),
  (23, 9, 'Catupiry', 800, true, 1),
  (24, 9, 'Cheddar', 800, true, 2),
  (25, 10, 'Meia porção', 0, true, 1),
  (26, 10, 'Porção inteira', 900, true, 2),
  (27, 11, 'Laranja', 0, true, 1),
  (28, 11, 'Acerola', 0, true, 2),
  (29, 11, 'Maracujá', 0, true, 3),
  (30, 11, 'Caju', 100, true, 4),
  (31, 12, 'Sem gás', 0, true, 1),
  (32, 12, 'Com gás', 100, true, 2),
  (33, 13, 'Cola', 0, true, 1),
  (34, 13, 'Guaraná', 0, true, 2),
  (35, 13, 'Laranja', 0, true, 3),
  (36, 13, 'Limão', 0, true, 4),
  (37, 14, 'Ao ponto', 0, true, 1),
  (38, 14, 'Bem passado', 0, true, 2)
on conflict (id) do nothing;

select setval('options_id_seq', (select coalesce(max(id), 1) from options));
