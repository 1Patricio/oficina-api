# Oficina API

Back-end do Sistema Integrado de Atendimento e Execução de Serviços de uma oficina mecânica, desenvolvido para o Tech Challenge da pós-graduação FIAP SOAT (Software Architecture). Nasceu como MVP na Fase 1 e evolui na Fase 2 com foco em qualidade, resiliência e escalabilidade.

- Grupo 67: Anderson Goularte Patricio (RM378389)
- Vídeo de apresentação da Fase 1: [youtu.be/SsgkOYAQypY](https://youtu.be/SsgkOYAQypY)
- Documentação DDD: [Event Storming](docs/ddd/event-storming.pdf), [diagramas](docs/ddd/diagramas.pdf) (UML, mapa de contextos e C4), [linguagem ubíqua](docs/ddd/linguagem-ubiqua.md) e o [board no Miro](https://miro.com/app/board/uXjVETvEsw4=/?share_link_id=103121745115)
- Collection completa das APIs: [docs/openapi.json](docs/openapi.json)
- Relatório de vulnerabilidades: [docs/vulnerabilidades.md](docs/vulnerabilidades.md)

## Objetivo

Digitalizar o atendimento da oficina: cadastro de clientes, veículos, serviços e peças, abertura e acompanhamento da ordem de serviço, orçamento com aprovação do cliente e controle de estoque.

### Objetivos da Fase 2

Com o aumento da demanda e a expansão para novas unidades, a oficina precisa de um sistema disponível e que acompanhe os horários de pico. Os objetivos desta fase são:

- **Qualidade do código:** aplicar Clean Code e Clean Architecture, com testes automatizados nos fluxos críticos.
- **Evolução das APIs:** abertura da ordem com os dados do cliente e do veículo, consulta de status, aprovação ou recusa do orçamento por notificação externa, listagem por prioridade e atualização de status por e-mail.
- **Escalabilidade:** executar a aplicação em Kubernetes, com o número de réplicas ajustado conforme o consumo.
- **Automação:** provisionar a infraestrutura com Terraform e fazer o deploy pelo pipeline de CI/CD.

## Solução

- **Cadastros:** clientes, veículos, serviços e materiais (peças e insumos) com CRUD completo. A exclusão é lógica (`deletedAt`) e, para clientes e veículos, cadastrar de novo o mesmo documento ou a mesma placa reativa o registro excluído.
- **Ordem de serviço:** nasce como `RECEBIDA` e segue por `DIAGNOSTICO`, `AGUARDANDO_APROVACAO`, `EXECUCAO`, `FINALIZADA` e `ENTREGUE`. Cada ordem recebe um número e guarda o orçamento com os serviços e os materiais usados.
- **Orçamento:** ao enviar o orçamento, o cliente recebe um e-mail com o número da ordem. Ele pode ser reenviado, aprovado ou rejeitado pela equipe e também pelo cliente, por rotas públicas que exigem o documento e a placa da ordem. Um sistema externo pode enviar a aprovação ou a recusa por um webhook protegido por token.
- **Estoque:** a baixa dos materiais acontece na aprovação do orçamento. Há uma rota de reposição e a edição de um material preserva o estoque.
- **Acompanhamento:** o cliente consulta suas ordens pela rota pública (documento e placa) e recebe um e-mail quando a ordem entra em `DIAGNOSTICO`, `EXECUCAO`, `FINALIZADA` ou `ENTREGUE`. A equipe consulta a situação atual de cada ordem e o tempo médio de execução.
- **Listagem de ordens:** vem na sequência execução, aguardando aprovação, diagnóstico e recebida, com as mais antigas primeiro. As finalizadas e as entregues só aparecem quando filtradas pelo status.
- **Autenticação:** as rotas da equipe exigem um token JWT, obtido no login. Um administrador é criado na subida da aplicação, se ainda não existir.
- **Integração contínua:** cada pull request passa por lint, typecheck, build, testes com cobertura e build da imagem Docker no GitHub Actions.

## Arquitetura

O código segue DDD e Clean Architecture, com um módulo por contexto e as camadas separadas dentro de cada um:

```text
src/
├── core/        # banco (Prisma), guards de JWT e de webhook, filtro de erros de domínio, pipes e DTOs comuns
├── shared/      # objetos de valor e erros de domínio usados por todos os módulos
└── modules/
    ├── clientes/
    ├── veiculos/
    ├── servicos/
    ├── estoque/
    ├── ordens-servico/
    └── usuarios/
```

Cada módulo tem a mesma divisão interna:

```text
<módulo>/
├── domain/       # entidades, objetos de valor e contratos dos repositórios
├── use-cases/    # um caso de uso por operação
├── infra/        # repositórios com Prisma
├── controllers/  # rotas, DTOs e documentação do Swagger
└── __test__/     # dublês de teste do módulo
```

As dependências apontam sempre para o domínio:

- `domain` não depende das outras camadas, nem de NestJS ou Prisma.
- `use-cases` depende só do domínio e fala com contratos de repositório. Do NestJS, usa apenas o `@Injectable` e o `Logger`.
- `infra` implementa os contratos do domínio, com Prisma, SMTP, bcrypt e JWT.
- `controllers` recebe a requisição e chama os casos de uso.
- O arquivo `.module.ts` de cada módulo liga os contratos às implementações.

Os testes ficam em `__test__` ao lado de cada camada.

A documentação DDD fica em `docs/ddd/`, exportada do [board do Miro](https://miro.com/app/board/uXjVETvEsw4=/?share_link_id=103121745115):

- [`event-storming.pdf`](docs/ddd/event-storming.pdf): os quatro Event Storming (criação da OS, gestão de peças e insumos, acompanhamento da OS e acesso da equipe) e a legenda.
- [`diagramas.pdf`](docs/ddd/diagramas.pdf): diagrama de classes UML, mapa de contextos e modelo C4 (contexto, contêineres e componentes).
- [`linguagem-ubiqua.md`](docs/ddd/linguagem-ubiqua.md): glossário dos termos do domínio e onde aparecem no código.

### Componentes da aplicação

A API é um único serviço NestJS. As setas entre os módulos mostram quem depende de quem:

```mermaid
flowchart LR
  equipe([Equipe da oficina]) -->|REST com JWT| api
  cliente([Cliente]) -->|rotas públicas| api
  externo([Sistema externo]) -->|webhook com token| api
  subgraph api [API NestJS]
    os[ordens-servico] --> clientes
    os --> veiculos
    os --> servicos
    os --> estoque
    veiculos --> clientes
    servicos --> estoque
    usuarios
  end
  api -->|Prisma| banco[(PostgreSQL)]
  api -->|SMTP| email[Servidor de e-mail]
  email -->|orçamento e status da ordem| cliente
```

## Tecnologias

- TypeScript e Node.js 24
- NestJS 11
- PostgreSQL 18 com Prisma 8
- JWT (`@nestjs/jwt`) e bcrypt para a senha
- Swagger/OpenAPI (`@nestjs/swagger`)
- Nodemailer, com o Mailpit como servidor SMTP local
- Vitest e Biome
- Docker e Docker Compose

## Por que PostgreSQL ?

O banco de dados principal da API é o PostgreSQL, um SGBD relacional escolhido pela natureza transacional do domínio da oficina. Como entidades como clientes, veículos, ordens de serviço, orçamentos e estoque são interdependentes, o uso do PostgreSQL garante a integridade e a consistência dos dados em operações que alteram múltiplos registros simultaneamente.

## Pré-requisitos

- Docker e Docker Compose, para subir a aplicação completa
- Node.js 24 (`.nvmrc`) e npm, para rodar os testes e o modo de desenvolvimento

## Variáveis de ambiente

Copie o arquivo de exemplo e ajuste os valores se quiser:

```bash
cp .env.example .env
```

| Variável | Descrição |
| --- | --- |
| `PORT` | Porta da API (padrão `3000`) |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Credenciais do PostgreSQL usadas pelo Docker Compose |
| `DATABASE_URL` | Conexão com o banco quando a aplicação roda fora do Docker |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` | Servidor SMTP e remetente dos e-mails |
| `JWT_SECRET` | Segredo do JWT, com no mínimo 32 caracteres |
| `WEBHOOK_TOKEN` | Token que o sistema externo envia para aprovar ou recusar o orçamento |
| `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Administrador criado na subida da aplicação |

## Como executar

### Com Docker (recomendado)

```bash
docker compose up --build
```

O Compose sobe o PostgreSQL, o Mailpit, aplica as migrações (`migrate`) e só então inicia a API (`app`).

| Serviço | Endereço |
| --- | --- |
| API | http://localhost:3000 |
| Swagger | http://localhost:3000/docs |
| Mailpit (e-mails enviados) | http://localhost:8025 |
| PostgreSQL | `localhost:5432` |

### Em modo de desenvolvimento

Suba só o banco e o Mailpit, aplique as migrações e rode a API com recarga automática:

```bash
npm ci
docker compose up -d postgres mailpit
npx prisma contract emit
npx prisma db migrate
npm run start:dev
```

## Autenticação

1. Abra o Swagger em http://localhost:3000/docs.
2. Chame `POST /auth/login` com `email` e `senha`, que são o `ADMIN_EMAIL` e a `ADMIN_PASSWORD` do `.env` (no exemplo, `admin@oficina.local` e `admin12345`).
3. Copie o `token` da resposta, clique em **Authorize** e cole o valor em `bearer`.

As rotas de `/clientes`, `/veiculos`, `/servicos`, `/materiais` e `/ordens-servico` exigem o token. Só `/ping`, `/auth/login` e `/public/ordens-servico` são abertas.

A rota `POST /webhooks/orcamentos` não usa o login. Ela exige o `WEBHOOK_TOKEN` do `.env` no cabeçalho `Authorization: Bearer <token>`. No Swagger, cole o valor em `webhook`.

## Rotas

| Recurso | Rotas |
| --- | --- |
| Saúde e login | `GET /ping` e `POST /auth/login` |
| Clientes, veículos, serviços e materiais | `POST /`, `GET /`, `GET /:id`, `PUT /:id` e `DELETE /:id` em cada recurso |
| Reposição de estoque | `POST /materiais/:id/reposicao` |
| Ordem de serviço (equipe) | `POST /ordens-servico`, `GET /ordens-servico`, `GET /ordens-servico/:id`, `GET /ordens-servico/:id/status`, `GET /ordens-servico/tempo-medio` |
| Fluxo da ordem | `POST /ordens-servico/:id/` com `itens`, `iniciar-diagnostico`, `enviar-orcamento`, `reenviar-orcamento`, `aprovar-orcamento`, `rejeitar-orcamento`, `finalizar` e `entregar` |
| Consulta e resposta do cliente | `GET /public/ordens-servico?documento=&placa=`, `POST /public/ordens-servico/:id/aprovar-orcamento` e `POST /public/ordens-servico/:id/rejeitar-orcamento` |
| Resposta do orçamento por sistema externo | `POST /webhooks/orcamentos` |

O detalhe de cada rota (corpo, query e respostas) está no Swagger.

A collection completa está em [`docs/openapi.json`](docs/openapi.json), gerada pelo Swagger. Ela pode ser importada no Postman ou no Bruno. Depois de importar, defina a variável `baseUrl` como `http://localhost:3000`.

Quando uma rota mudar, gere o arquivo de novo com a API no ar:

```bash
curl http://localhost:3000/docs-json -o docs/openapi.json
```

## Fluxo da ordem de serviço

1. A equipe abre a ordem (`POST /ordens-servico`) com os dados do cliente (documento, nome e e-mail), os do veículo (placa, ano, marca e modelo) e, se quiser, serviços e materiais. Se o documento ou a placa já tiverem cadastro, a ordem usa o cadastro existente, sem alterar os dados. Se não tiverem, o cliente e o veículo são cadastrados junto com a ordem. Um veículo de outro cliente é recusado.
2. Inicia o diagnóstico e inclui os itens necessários (serviços e materiais). Os itens só podem ser alterados até o envio do orçamento.
3. Envia o orçamento, que precisa ter ao menos um item. O cliente recebe o e-mail com o número da ordem, visível no Mailpit, e a ordem passa para `AGUARDANDO_APROVACAO`.
4. O cliente consulta a ordem pela rota pública e aprova ou rejeita o orçamento. A resposta também pode ser registrada pela equipe ou enviada por um sistema externo. A aprovação baixa o estoque e leva a ordem para `EXECUCAO`. A rejeição devolve a ordem para `DIAGNOSTICO`, onde os itens podem ser ajustados e o orçamento enviado de novo.
5. A equipe finaliza a ordem e entrega o veículo.

O cliente recebe um e-mail sempre que a ordem entra em `DIAGNOSTICO`, `EXECUCAO`, `FINALIZADA` ou `ENTREGUE`. Se esse envio falhar, a mudança de status continua valendo e a falha fica no log da API.

## Testes

```bash
npm test                # executa todos os testes
npm run test:watch      # modo observação
npm run test:coverage   # testes com cobertura
```

Qualidade do código:

```bash
npm run lint            # Biome
npm run typecheck       # TypeScript
```

## Análise de vulnerabilidades

O `npm audit` de produção (`npm audit --omit=dev`) não aponta nenhuma vulnerabilidade. O audit completo aponta 3 moderadas, todas em dependências de desenvolvimento (`@nestjs/cli`, `glob` e `minimatch`), que não vão para a imagem Docker. O relatório com os avisos, a avaliação de risco e o tratamento está em [`docs/vulnerabilidades.md`](docs/vulnerabilidades.md).
