# BOBO Água

Aplicação web mobile-first para gestão demonstrativa de uma empresa de produção e distribuição de água purificada em Angola.

## Executar localmente

```sh
npm install
npm run dev
```

Para validar a compilação e o lint:

```sh
npm run build
npm run lint
```

## Funcionalidades

O painel inclui dashboard e módulos de produtos, produção, stock, vendas presenciais, encomendas, clientes, distribuição, despesas, relatórios e configurações. A loja pública está disponível em `/loja`, com catálogo, carrinho, checkout e acompanhamento em `/acompanhar`. Os dados operacionais são partilhados entre módulos e persistidos no LocalStorage do navegador; não existe backend nesta fase.

As operações validam dados obrigatórios, preços e quantidades, impedem movimentos de stock negativos, reservam o inventário uma única vez quando uma encomenda é confirmada e sincronizam o estado da encomenda ao concluir ou cancelar uma entrega. O dashboard e os relatórios usam os registos operacionais após a primeira actividade; as encomendas entregues entram na receita efectivada. Enquanto não há actividade, o dashboard mantém os indicadores de demonstração já existentes.

O catálogo é inicializado com bidões de 5, 6, 10, 20 e 25 litros. Configure os preços e registe a entrada de água, bidões cheios e vazios em **Stock** antes de registar uma venda ou confirmar uma encomenda. A produção usa bidões vazios existentes e aumenta a água e o stock cheio da capacidade indicada. Na **Loja digital**, só aparecem produtos activos com preço e stock disponíveis. As encomendas online ficam pendentes, e o stock é reservado quando a equipa as confirma.

Configure perfil comercial, horários, zonas e taxas de entrega, métodos de pagamento, alertas de stock e identidade visual em **Configurações**. Pagamentos são apenas registados como método escolhido; não são processados pela aplicação. Relatórios reconhecem encomendas entregues e não contam encomendas pendentes como receita.

Os dados ficam limitados ao navegador e podem ser removidos ao limpar os dados locais do site. Não existe backend, sincronização entre navegadores ou autenticação nesta fase.
